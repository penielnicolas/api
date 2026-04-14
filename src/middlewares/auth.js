const { prisma } = require("../config/database");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");
const { ROLE_PERMISSIONS, ROLES } = require("../utils/roles");

exports.authenticate = catchAsync(async (req, res, next) => {
    const token = req.cookies['adscity.sid'];
    if (!token) return next(new AppError('Token manquant', 401));

    // Vérification de la session dans la base centrale
    const session = await prisma.session.findUnique({
        where: { token },
        include: { user: true },
    });

    // Validation de la session
    if (!session || !session.isCurrent || session.expiresAt < new Date()) {
        res.clearCookie('adscity.sid', {
            domain: process.env.NODE_ENV === 'development' ? 'localhost' : '.adscity.net',
            path: '/',
        });
        return next(new AppError('Session expirée ou invalide', 401));
    };

    // Mettre à jour la dernière activité
    await prisma.session.update({
        where: { id: session.id },
        data: { updatedAt: new Date() }
    });

    req.user = session.user;
    req.session = session;
    next();
});

exports.authorize = catchAsync(async (req, res, next) => {
    const allowedRoles = [
        ROLES.ADMIN,
        ROLES.AD_MODERATOR,
        ROLES.USER_MODERATOR,
        ROLES.SUPER_ADMIN,
        ROLES.SUPPORT_AGENT,
        ROLES.SUPPORT_MANAGER,
    ]

    if (!req.user) {
        return next(new AppError("Non authentifié", 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
        return next(new AppError('Accès non autorisé', 403));
    }

    next();
});

exports.checkConcurrentSession = catchAsync(async (req, res, next) => {
    if (!req.user) return next();

    try {
        // Vérifier si l'utilisateur a d'autres sessions actives
        const otherSessions = await prisma.session.findMany({
            where: {
                userId: req.user.id,
                isCurrent: true,
                id: { not: req.session.id },
                expiresAt: { gt: new Date() }
            }
        });

        if (otherSessions.length > 0) {
            req.concurrentSessions = otherSessions;

            // Ajouter un header pour informer le client
            res.set('X-Concurrent-Sessions', otherSessions.length);
            res.set('X-Session-Id', req.session.id);
        }

        next();
    } catch (error) {
        console.error('Concurrent session check error:', error);
        next();
    }
});

exports.authorizeAdmin = catchAsync(async (req, res, next) => {
    const user = req.user;

    if (!user) {
        return next(new AppError('Utilisateur non authentifié', 401));
    }

    if (user.role !== 'ADMIN') {
        return next(new AppError('Accès non autorisé pour ce rôle', 403));
    }

    next();
});

exports.authorizeSuperAdmin = catchAsync(async (req, res, next) => {
    const user = req.user;

    if (!user) {
        return next(new AppError('Utilisateur non authentifié', 401));
    }

    if (user.role !== 'SUPER_ADMIN') {
        return next(new AppError('Accès non autorisé pour ce rôle', 403));
    }

    next();
});

// Middleware pour vérifier que c'est bien le propriétaire de la ressource ou un ADMIN
exports.authorizeUser = catchAsync(async (req, res, next) => {

    if (req.user.role !== 'USER') {
        return next(new AppError("Accès refusé. Vous ne pouvez accéder qu\'à vos propres ressources.", 403));
    }
    next();
})

exports.requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Nnon authentifié', 401));
        }

        // SUPER_ADMIN a tout
        if (req.user.role === 'SUPER_ADMIN') {
            return next();
        }

        // Vérifier la permission
        const rolePermissions = ROLE_PERMISSIONS[req.user.role] || [];

        if (!rolePermissions.includes(permission)) {
            return next(new AppError('Permission insuffisante', 403));
        }

        next();
    }
}

exports.checkCaptcha = async (token) => {
    try {
        const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY;

        const response = await fetch(`https://www.google.com/recaptcha/api/siteverify`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: `secret=${RECAPTCHA_SECRET_KEY}&response=${token}`
        });

        const data = await response.json();

        console.log('Captcha verification response:', data);

        return {
            success: data.success,
            score: data.score, // Only available in v3
            action: data.action, // Only available in v3
            timestamp: data.challenge_ts,
            hostname: data.hostname
        };
    } catch (error) {
        console.error('Error verifying captcha:', error);
        return { success: false };
    }
};

// Middleware de vérification de domaine
exports.checkDomain = async (allowedDomains) => {
    return (req, res, next) => {
        if (!allowedDomains.some(domain => origin.includes(domain))) {
            return res.status(403).json({
                error: 'Access not allowed from this domain.'
            });
        }
        next();
    };
};

// Helper pour identifier le service depuis l'host
exports.getServiceFromHost = (host) => {
    if (host.includes('auth.')) return 'auth';
    if (host.includes('account.')) return 'account';
    if (host.includes('admin.')) return 'admin';
    if (host.includes('dashboard.')) return 'dashboard';
    if (host.includes('help.')) return 'help';
    if (host.includes('pay.')) return 'pay';
    return 'app'; // domaine principal
}