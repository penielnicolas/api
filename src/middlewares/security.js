const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// Limitation du taux de création d'annonces
const createAdLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 heure
    max: 10, // Maximum 10 annonces par heure
    message: 'Trop d\'annonces créées, veuillez réessayer plus tard',
    keyGenerator: (req) => req.user?.id || req.ip
});

// Limitation des requêtes par IP
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    message: 'Trop de requêtes, veuillez réessayer plus tard'
});

// Middleware de nettoyage des headers
const securityHeaders = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
});

// Validation du Content-Type
const validateContentType = (req, res, next) => {
    const allowedTypes = ['application/json'];
    const contentType = req.headers['content-type'];

    if (req.method !== 'GET' && !allowedTypes.includes(contentType)) {
        return res.status(415).json({ error: 'Content-Type non supporté' });
    }
    next();
};

module.exports = {
    createAdLimiter,
    globalLimiter,
    securityHeaders,
    validateContentType
};