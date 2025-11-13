require('dotenv').config();

const config = {
    // Configuration du serveur
    server: {
        port: parseInt(process.env.PORT) || 3000,
        env: process.env.NODE_ENV || 'development',
        nodeEnv: process.env.NODE_ENV || 'development',
        isProduction: process.env.NODE_ENV === 'production',
        isDevelopment: process.env.NODE_ENV === 'development',
        isStaging: process.env.NODE_ENV === 'staging'
    },

    // Configuration de l'API
    api: {
        prefix: process.env.API_PREFIX || '/v1',
        version: process.env.API_VERSION || '1.0.0',
        name: process.env.API_NAME || 'AdsCity API Gateway',
        description: process.env.API_DESCRIPTION || 'API Gateway for AdsCity ecosystem',
        cors: {
            origins: process.env.ALLOWED_ORIGINS ?
                process.env.ALLOWED_ORIGINS.split(',') :
                ['http://localhost:3000', 'http://localhost:5173']
        }
    },

    // Configuration de sécurité
    security: {
        jwtSecret: process.env.JWT_SECRET || 'fallback_jwt_secret_change_in_production',
        jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
        bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS) || 12,
        rateLimit: {
            windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
            max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
        }
    },

    // Configuration de la base de données
    database: {
        url: process.env.DATABASE_URL || 'postgresql://postgres:RPUZIHJuX4keNwCN@localhost:5432/adscity_gateway',
        maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS) || 20,
        timeout: parseInt(process.env.DB_TIMEOUT) || 30000
    },

    // Configuration Redis
    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        password: process.env.REDIS_PASSWORD || null,
        ttl: parseInt(process.env.REDIS_TTL) || 3600 // 1 hour
    },

    // URLs des services microservices
    services: {
        auth: {
            url: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
            timeout: parseInt(process.env.AUTH_SERVICE_TIMEOUT) || 10000
        },
        account: {
            url: process.env.ACCOUNT_SERVICE_URL || 'http://localhost:3002',
            timeout: parseInt(process.env.ACCOUNT_SERVICE_TIMEOUT) || 10000
        },
        ads: {
            url: process.env.ADS_SERVICE_URL || 'http://localhost:3003',
            timeout: parseInt(process.env.ADS_SERVICE_TIMEOUT) || 15000
        },
        beauty: {
            url: process.env.BEAUTY_SERVICE_URL || 'http://localhost:3004',
            timeout: parseInt(process.env.BEAUTY_SERVICE_TIMEOUT) || 10000
        },
        social: {
            url: process.env.SOCIAL_SERVICE_URL || 'http://localhost:3005',
            timeout: parseInt(process.env.SOCIAL_SERVICE_TIMEOUT) || 10000
        },
        logistics: {
            url: process.env.LOGISTICS_SERVICE_URL || 'http://localhost:3006',
            timeout: parseInt(process.env.LOGISTICS_SERVICE_TIMEOUT) || 15000
        },
        pharma: {
            url: process.env.PHARMA_SERVICE_URL || 'http://localhost:3007',
            timeout: parseInt(process.env.PHARMA_SERVICE_TIMEOUT) || 10000
        },
        pay: {
            url: process.env.PAY_SERVICE_URL || 'http://localhost:3008',
            timeout: parseInt(process.env.PAY_SERVICE_TIMEOUT) || 10000
        }
    },

    // Configuration CDN et uploads
    cdn: {
        baseUrl: process.env.CDN_BASE_URL || 'https://cdn.adscity.net',
        uploadServiceUrl: process.env.UPLOAD_SERVICE_URL || 'https://upload.adscity.net',
        maxFileSize: {
            avatar: 2 * 1024 * 1024, // 2MB
            adImage: 5 * 1024 * 1024, // 5MB
            adVideo: 50 * 1024 * 1024, // 50MB
            document: 10 * 1024 * 1024 // 10MB
        }
    },

    // Configuration des logs
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: process.env.LOG_FORMAT || 'combined',
        directory: process.env.LOG_DIRECTORY || './logs'
    },

    // Configuration monitoring et santé
    health: {
        checkInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL) || 30000, // 30 seconds
        timeout: parseInt(process.env.HEALTH_CHECK_TIMEOUT) || 5000
    },

    // Configuration email (pour notifications)
    email: {
        enabled: process.env.EMAIL_ENABLED === 'true',
        provider: process.env.EMAIL_PROVIDER || 'smtp',
        from: process.env.EMAIL_FROM || 'noreply@adscity.net',
        smtp: {
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        }
    },

    // Configuration cache
    cache: {
        enabled: process.env.CACHE_ENABLED !== 'false',
        defaultTTL: parseInt(process.env.CACHE_DEFAULT_TTL) || 300, // 5 minutes
        checkPeriod: parseInt(process.env.CACHE_CHECK_PERIOD) || 600
    },

    // Feature flags
    features: {
        cdnUpload: process.env.FEATURE_CDN_UPLOAD !== 'false',
        rateLimiting: process.env.FEATURE_RATE_LIMITING !== 'false',
        requestLogging: process.env.FEATURE_REQUEST_LOGGING === 'true',
        serviceMonitoring: process.env.FEATURE_SERVICE_MONITORING === 'true'
    }
};

// Validation de la configuration
function validateConfig() {
    const required = [
        'JWT_SECRET',
        'DATABASE_URL'
    ];

    const missing = required.filter(key => !process.env[key]);

    if (missing.length > 0) {
        console.warn('⚠️  Variables d\'environnement manquantes:', missing);

        if (config.server.isProduction) {
            throw new Error(`Variables requises manquantes: ${missing.join(', ')}`);
        }
    }

    // Validation des URLs de services
    Object.entries(config.services).forEach(([serviceName, serviceConfig]) => {
        if (!serviceConfig.url) {
            console.warn(`⚠️  URL manquante pour le service: ${serviceName}`);
        }
    });

    console.log('✅ Configuration chargée avec succès');
    console.log(`🏠 Environnement: ${config.server.env}`);
    console.log(`🌐 Port: ${config.server.port}`);
    console.log(`📚 API Prefix: ${config.api.prefix}`);
}

// Exécuter la validation
validateConfig();

module.exports = config;