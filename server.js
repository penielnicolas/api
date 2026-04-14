const express = require('express');
const http = require('http');
const path = require('path');
const colors = require('colors');
const morgan = require('morgan');
const fs = require('fs');
const crypto = require('crypto');
const cron = require('node-cron');
const compression = require('compression');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const initSocket = require('./src/config/socket');
const { connectDB } = require('./src/config/database');
const feedScoreJob = require('./src/cron/feedScoreJob');

const router = require('./src/app');
const { cleanupVerificationCodes } = require('./src/cron/cleanup-verification-codes');

// Swagger
const { swaggerUi, specs, swaggerOptions } = require('./src/utils/swagger');
const { main } = require('./src/scripts/seed');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const USE_CDN = process.env.USE_CDN === 'true' || NODE_ENV === 'production';
const isProduction = process.env.NODE_ENV === 'production';

// ========================
// CONFIGURATION ENVIRONNEMENT
// ========================

const DOMAIN = isProduction ? '.adscity.net' : 'localhost';
const PROTOCOL = isProduction ? 'https' : 'http';

console.log(`🌍 Environment: ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}`);
console.log(`🌐 Domain: ${DOMAIN}`);
console.log(`🔐 Protocol: ${PROTOCOL}`);

// ========================
// MIDDLEWARE DE SÉCURITÉ (Production seulement)
// ========================

if (isProduction) {
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", "data:", "https:"],
            },
        },
        crossOriginEmbedderPolicy: false
    }));

    app.use(compression());

    // Logging en production
    const accessLogStream = fs.createWriteStream(
        path.join(__dirname, 'access.log'),
        { flags: 'a' }
    );
    app.use(morgan('combined', { stream: accessLogStream }));
} else {
    // Logging détaillé en développement
    app.use(morgan('dev'));
}

if (!isProduction) {
    app.use((req, res, next) => {
        console.log('=== REQUEST ===');
        console.log('Method:', req.method);
        console.log('URL:', req.url);
        console.log('Origin:', req.headers.origin);
        console.log('Host:', req.headers.host);
        console.log('================');
        next();
    });
}

// ========================
// MIDDLEWARE DE BASE
// ========================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Trust proxy pour les cookies cross-domain (Production)
if (isProduction) {
    app.set('trust proxy', 1);
}

// Middleware pour ajouter les headers de cache appropriés
app.use('/public', (req, res, next) => {
    // Ajouter des headers pour optimiser le cache CDN
    res.set({
        'Cache-Control': 'public, max-age=86400', // 1 jour
        'Vary': 'Accept-Encoding',
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff'
    });

    // Pour les images, ajouter des headers spécifiques
    if (req.path.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
        res.set({
            'Cache-Control': 'public, max-age=31536000', // 1 an pour les images
            'X-Content-Type-Options': 'nosniff'
        });

        // Ajouter un ETag pour la validation de cache
        const filePath = path.join(__dirname, './src/public', req.path);
        if (fs.existsSync(filePath)) {
            const fileBuffer = fs.readFileSync(filePath);
            const hash = crypto.createHash('md5').update(fileBuffer).digest('hex');
            res.set('ETag', `"${hash}"`);
        }
    }

    next();
});

// ==============================================
// 3. SERVIR LES FICHIERS STATIQUES
// ==============================================
// Option 1: Mode normal (sans CDN)
if (!USE_CDN) {
    console.log('📁 Mode: Servir fichiers statiques directement');
    app.use('/public', express.static(path.join(__dirname, './src/public'), {
        maxAge: '1d', // Cache navigateur: 1 jour
        etag: true,
        lastModified: true,
        setHeaders: (res, path) => {
            // Headers supplémentaires pour certains types de fichiers
            if (path.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
                res.set('Cache-Control', 'public, max-age=31536000');
            }
        }
    }));
} else {
    console.log('🌐 Mode: Utilisation du CDN activée');

    // Option 2: En production, on peut désactiver le service direct
    // ou le garder comme fallback
    app.use('/public', express.static(path.join(__dirname, './src/public'), {
        maxAge: '300s', // Cache court en attendant le CDN
        etag: true
    }));
}


// Documentation Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));

// Export OpenAPI spec en JSON
app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
});

// API routes
app.use('/v1', router);

app.set('trust proxy', 1);

// Socket.io init
const io = initSocket(server);

app.set('io', io);

// ==============================================
// 4. HELPER POUR GÉNÉRER LES URLS AVEC CDN
// ==============================================

/**
 * Génère l'URL d'un fichier public, avec CDN si activé
 * @param {string} filePath - Chemin relatif du fichier
 * @returns {string} URL complète
 */
function getPublicUrl(filePath) {
    // Supprimer le slash initial si présent
    const cleanPath = filePath.startsWith('/') ? filePath.substring(1) : filePath;

    if (USE_CDN) {
        // Utiliser le CDN
        return `${CDN_URL}/public/${cleanPath}`;
    } else {
        // URL directe
        return `/public/${cleanPath}`;
    }
}

// API pour récupérer la configuration des assets
app.get('/api/config/assets', (req, res) => {
    res.json({
        cdn: {
            enabled: USE_CDN,
            url: USE_CDN ? CDN_URL : null
        },
        paths: {
            public: '/public',
            images: '/public/images',
            uploads: '/public/uploads'
        }
    });
});

// ==============================================
// 6. PURGE DE CACHE (POUR LE CDN)
// ==============================================

// Webhook pour purger le cache du CDN (à appeler quand on upload un nouveau fichier)
app.post('/api/cdn/purge', (req, res) => {
    const { filePath, secret } = req.body;

    // Vérifier le secret (en production, utiliser une vraie authentification)
    if (secret !== process.env.CDN_PURGE_SECRET) {
        return res.status(403).json({ error: 'Accès non autorisé' });
    }

    // Appeler le CDN pour purger le cache
    // À implémenter selon votre configuration CDN
    console.log(`🔄 Purge CDN demandée pour: ${filePath}`);

    res.json({
        success: true,
        message: 'Purge CDN demandée',
        file: filePath
    });
})

// ==============================================
// 7. FALLBACK POUR LES FICHIERS NON TROUVÉS
// ==============================================

// Route de fallback pour les fichiers non trouvés
app.use('/public/', (req, res) => {
    const requestedPath = req.params[0];
    console.log(`⚠️ Fichier non trouvé: ${requestedPath}`);

    res.status(404).json({
        error: 'Fichier non trouvé',
        path: requestedPath,
        cdnEnabled: USE_CDN,
        suggestion: USE_CDN ?
            `Vérifiez si le fichier est disponible sur ${CDN_URL}/public/${requestedPath}` :
            'Vérifiez le chemin du fichier'
    });
});

// Fonction pour afficher les URLs au démarrage
function displayStartupInfo(port) {
    const baseUrl = `http://localhost:${port}`;

    console.log(`
    🚀 API Server démarré !
    Port: ${PORT}
    Environnement: ${NODE_ENV}
    CDN: ${USE_CDN ? '✅ Activé (' + CDN_URL + ')' : '❌ Désactivé'}
    Public files: http://localhost:${PORT}/public
    API Example: http://localhost:${PORT}/api/realty/123
    `);


    console.log('\n' + colors.blue('='.repeat(60)));
    console.log(colors.yellow.bold('🚀 ADS-CITY API GATEWAY'));
    console.log(colors.blue('='.repeat(60)));

    console.log(colors.white.bold('\n📚 DOCUMENTATION & OUTILS:'));
    console.log(`   ${colors.green('📖')} ${colors.white('Swagger UI')}    → ${colors.cyan(`${baseUrl}/api-docs`)}`);
    console.log(`   ${colors.green('📄')} ${colors.white('OpenAPI JSON')}  → ${colors.cyan(`${baseUrl}/api-docs.json`)}`);
    console.log(`   ${colors.green('🩺')} ${colors.white('Health Check')}  → ${colors.cyan(`${baseUrl}/v1/health`)}`);

    console.log(colors.white.bold('\n🔗 PRINCIPAUX ENDPOINTS:'));
    console.log(`   ${colors.blue('🔐')} ${colors.white('Authentication')} → ${colors.cyan(`${baseUrl}/v1/auth`)}`);
    console.log(`   ${colors.blue('👤')} ${colors.white('Users')}          → ${colors.cyan(`${baseUrl}/v1/account`)}`);
    console.log(`   ${colors.blue('📢')} ${colors.white('Ads')}            → ${colors.cyan(`${baseUrl}/v1/ads`)}`);
    console.log(`   ${colors.blue('💰')} ${colors.white('Payments')}       → ${colors.cyan(`${baseUrl}/v1/payments`)}`);
    console.log(`   ${colors.blue('📦')} ${colors.white('Logistics')}      → ${colors.cyan(`${baseUrl}/v1/logistics`)}`);
    console.log(`   ${colors.blue('🚗')} ${colors.white('Automobile')}     → ${colors.cyan(`${baseUrl}/v1/auto`)}`);
    console.log(`   ${colors.blue('🏠')} ${colors.white('Immobilier')}     → ${colors.cyan(`${baseUrl}/v1/realty`)}`);

    console.log(colors.white.bold('\n⚙️  CONFIGURATION:'));
    console.log(`   ${colors.magenta('🌍')} ${colors.white('Environnement')} → ${colors.yellow(process.env.NODE_ENV || 'development')}`);
    console.log(`   ${colors.magenta('🚀')} ${colors.white('Port')}          → ${colors.yellow(port)}`);
    console.log(`   ${colors.magenta('🔒')} ${colors.white('Trust proxy')}   → ${colors.yellow(app.get('trust proxy'))}`);

    console.log(colors.green('\n' + '='.repeat(60)));
    console.log(colors.green.bold('✅ Serveur démarré avec succès!'));
    console.log(colors.green('='.repeat(60) + '\n'));
}

// Démarrage
connectDB().then(() => {
    server.listen(PORT, async () => {
        // await main();

        // await seedMarketCategories();

        // startPlacementInsightCron();

        cleanupVerificationCodes();

        // Affichage des informations de démarrage
        displayStartupInfo(PORT);

        console.log(`🔐 CSRF configured for development`);


    });
});

// Toutes les heures à l'heure pile
cron.schedule('0 * * * *', async () => {
    try {
        const result = await feedScoreJob.run()
        console.log(`[cron] feedScore: ${result.updated} annonces mises à jour`)
    } catch (err) {
        console.error('[cron] feedScore error:', err)
    }
})

// Gestion propre de l'arrêt
process.on('SIGINT', () => {
    console.log('\n⚠️  Arrêt du serveur en cours...');
    server.close(() => {
        console.log('✅ Serveur arrêté proprement');
        process.exit(0);
    });
});

process.on('SIGTERM', () => {
    console.log('\n⚠️  Arrêt du serveur (SIGTERM)...');
    server.close(() => {
        console.log('✅ Serveur arrêté proprement');
        process.exit(0);
    });
});