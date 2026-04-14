const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const userActivityService = require("../services/user.service");

class SessionController {
    getSessions = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { includeExpired = false, includeRevoked = false } = req.query;

        const whereClause = {
            userId: userId
        };

        // Filtrer par statut
        if (!includeExpired) {
            whereClause.expiresAt = {
                gt: new Date()
            };
        }

        if (!includeRevoked) {
            whereClause.isRevoked = false;
        }

        const sessions = await prisma.session.findMany({
            where: whereClause,
            orderBy: {
                createdAt: 'desc'
            },
            select: {
                id: true,
                token: true,
                userAgent: true,
                ipAddress: true,
                deviceType: true,
                browser: true,
                os: true,
                location: true,
                isCurrent: true,
                isRevoked: true, // MAINTENANT DISPONIBLE
                createdAt: true,
                expiresAt: true,
                updatedAt: true
            }
        });

        // Calculer les statistiques
        const stats = {
            total: sessions.length,
            active: sessions.filter(s => new Date(s.expiresAt) > new Date() && !s.isRevoked).length,
            current: sessions.filter(s => s.isCurrent).length,
            expired: sessions.filter(s => new Date(s.expiresAt) <= new Date()).length,
            revoked: sessions.filter(s => s.isRevoked).length
        };

        res.status(200).json({
            success: true,
            message: "Sessions récupérées avec succès",
            data: sessions,
            meta: {
                stats: stats,
                currentSessionId: req.session?.id
            }
        });
    });

    getSessionById = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { sessionId } = req.params;

        const session = await prisma.session.findFirst({
            where: {
                id: sessionId,
                userId: userId
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                    }
                }
            }
        });

        if (!session) {
            return next(new AppError("Session non trouvée", 404));
        }

        // Formater la réponse
        const sessionData = {
            id: session.id,
            token: session.token,
            userAgent: session.userAgent,
            ipAddress: session.ipAddress,
            deviceType: session.deviceType,
            browser: session.browser,
            os: session.os,
            location: session.location,
            isCurrent: session.isCurrent,
            isRevoked: session.isRevoked,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
            lastAccessedAt: session.lastAccessedAt,
            user: session.user
        };

        res.status(200).json({
            success: true,
            message: "Session récupérée avec succès",
            data: sessionData
        });
    });

    revokeSessionById = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { sessionId } = req.params;

        const session = await prisma.session.findFirst({
            where: {
                id: sessionId,
                userId: userId
            }
        });

        if (!session) {
            return next(new AppError("Session non trouvée", 404));
        }

        // Empêcher la révocation de la session actuelle via cette route
        if (session.isCurrent) {
            return next(new AppError(
                "Impossible de révoquer la session actuelle. Utilisez la déconnexion à la place.",
                400
            ));
        }

        // Vérifier si la session est déjà révoquée
        if (session.isRevoked) {
            return next(new AppError("Cette session est déjà révoquée", 400));
        }

        // Marquer comme révoquée (avec expiration immédiate)
        const revokedSession = await prisma.session.update({
            where: {
                id: sessionId
            },
            data: {
                isRevoked: true,
                expiresAt: new Date(), // Expiration immédiate
                updatedAt: new Date()
            }
        });

        // Log d'activité
        await ActivityService.log(
            userId,
            'SESSION_REVOKED',
            `Session révoquée: ${session.deviceType} - ${session.browser} - ${session.ipAddress}`,
            req,
            {
                sessionId: sessionId,
                deviceType: session.deviceType,
                browser: session.browser,
                ipAddress: session.ipAddress
            }
        );

        res.status(200).json({
            success: true,
            message: "Session révoquée avec succès",
            data: {
                id: revokedSession.id,
                revokedAt: new Date(),
                expiresAt: revokedSession.expiresAt
            }
        });
    });

    // Révoquer toutes les sessions sauf la courante
    revokeOtherSessions = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const currentSessionId = req.session.id;

        const result = await prisma.session.updateMany({
            where: {
                userId: userId,
                id: { not: currentSessionId },
                expiresAt: { gt: new Date() },
                isRevoked: false // MAINTENANT DISPONIBLE
            },
            data: {
                isRevoked: true,
                expiresAt: new Date(),
                updatedAt: new Date()
            }
        });

        // Log d'activité
        await userActivityService.log(
            userId,
            'SESSIONS_REVOKED_ALL',
            `Toutes les autres sessions révoquées (${result.count} sessions)`,
            req
        );

        res.status(200).json({
            success: true,
            message: `${result.count} session(s) révoquée(s) avec succès`,
            data: {
                revokedCount: result.count
            }
        });
    });
};

module.exports = new SessionController();