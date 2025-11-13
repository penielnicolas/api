const express = require('express');
const http = require('http');
const path = require('path');
const colors = require('colors');
const morgan = require('morgan');
const fs = require('fs');
const compression = require('compression');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const initSocket = require('./src/config/socket');
const { connectDB } = require('./src/config/database');

const router = require('./src/app');
const { cleanupVerificationCodes } = require('./src/cron/cleanup-verification-codes');
const { testMailConnection } = require('./src/config/smtp')

// Swagger
const { swaggerUi, specs, swaggerOptions } = require('./src/utils/swagger');
const { main } = require('./src/scripts/seed');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4000;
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

// Fichiers publics
app.use('/public', express.static(path.join(__dirname, './src/public')));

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
initSocket(server);

// Fonction pour afficher les URLs au démarrage
function displayStartupInfo(port) {
    const baseUrl = `http://localhost:${port}`;

    console.log('\n' + colors.blue('='.repeat(60)));
    console.log(colors.yellow.bold('🚀 ADS-CITY API GATEWAY'));
    console.log(colors.blue('='.repeat(60)));

    console.log(colors.white.bold('\n📚 DOCUMENTATION & OUTILS:'));
    console.log(`   ${colors.green('📖')} ${colors.white('Swagger UI')}    → ${colors.cyan(`${baseUrl}/api-docs`)}`);
    console.log(`   ${colors.green('📄')} ${colors.white('OpenAPI JSON')}  → ${colors.cyan(`${baseUrl}/api-docs.json`)}`);
    console.log(`   ${colors.green('🩺')} ${colors.white('Health Check')}  → ${colors.cyan(`${baseUrl}/v1/health`)}`);

    console.log(colors.white.bold('\n🔗 PRINCIPAUX ENDPOINTS:'));
    console.log(`   ${colors.blue('🔐')} ${colors.white('Authentication')} → ${colors.cyan(`${baseUrl}/v1/auth`)}`);
    console.log(`   ${colors.blue('👤')} ${colors.white('Users')}          → ${colors.cyan(`${baseUrl}/v1/users`)}`);
    console.log(`   ${colors.blue('📢')} ${colors.white('Ads')}            → ${colors.cyan(`${baseUrl}/v1/ads`)}`);
    console.log(`   ${colors.blue('💰')} ${colors.white('Payments')}       → ${colors.cyan(`${baseUrl}/v1/payments`)}`);
    console.log(`   ${colors.blue('📦')} ${colors.white('Logistics')}      → ${colors.cyan(`${baseUrl}/v1/logistics`)}`);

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
        await main();
        await testMailConnection();

        cleanupVerificationCodes();

        // Affichage des informations de démarrage
        displayStartupInfo(PORT);

        console.log(`🔐 CSRF configured for development`);
    });
});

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