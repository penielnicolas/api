const { prisma } = require('../config/database');
const { 
    analyzeUserAgent, 
    createDeviceSignature 
} = require('../utils/device.utils');

class SessionService {
    // Créer une session avec analyse de sécurité
    static async createSession(userId, req, rememberMe = false, token, expiry) {
        const userAgent = req.headers['user-agent'];
        const ipAddress = req.ip;

        // Analyser l'user-agent pour détecter le device
        const deviceInfo = analyzeUserAgent(userAgent);
        const locationInfo = await getLocationFromIP(ipAddress);

        const session = await prisma.session.create({
            data: {
                userId: userId,
                token: token,
                expiresAt: expiry,
                userAgent: userAgent,
                ipAddress: ipAddress,
                deviceType: deviceInfo.deviceType,
                browser: deviceInfo.browser,
                os: deviceInfo.os,
                location: locationInfo.country,
                isCurrent: true // Marquer comme session active
            }
        });

        // Désactiver les autres sessions "current" pour cet utilisateur
        await prisma.session.updateMany({
            where: {
                userId: userId,
                id: { not: session.id },
                isCurrent: true
            },
            data: { isCurrent: false }
        });

        return session;
    };

    // Récupérer les sessions actives avec analyse
    static async getUserSessions(userId) {
        const sessions = await prisma.session.findMany({
            where: {
                userId: userId,
                expiresAt: { gt: new Date() }
            },
            orderBy: { createdAt: 'desc' },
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
                createdAt: true,
                expiresAt: true
            }
        });

        return sessions;
    };

    // Détecter les activités suspectes
    static async detectSuspiciousActivity(userId, currentSession) {
        const recentSessions = await prisma.session.findMany({
            where: {
                userId: userId,
                createdAt: {
                    gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // 24h
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        const alerts = [];

        // Vérifier les connexions depuis des localisations différentes
        const uniqueLocations = [...new Set(recentSessions.map(s => s.location))];
        if (uniqueLocations.length > 2) {
            alerts.push({
                type: 'MULTIPLE_LOCATIONS',
                severity: 'HIGH',
                message: `Connexions depuis ${uniqueLocations.length} pays différents en 24h`
            });
        }

        // Vérifier les devices différents
        const uniqueDevices = [...new Set(recentSessions.map(s => s.deviceType))];
        if (uniqueDevices.length > 3) {
            alerts.push({
                type: 'MULTIPLE_DEVICES',
                severity: 'MEDIUM',
                message: `Connexions depuis ${uniqueDevices.length} types d'appareils différents`
            });
        }

        return alerts;
    };

    // Terminer une session spécifique
    static async revokeSession(sessionId, userId) {
        return await prisma.session.deleteMany({
            where: {
                id: sessionId,
                userId: userId // Sécurité : s'assurer que l'user possède la session
            }
        });
    };

    // Terminer toutes les sessions sauf la current
    static async revokeOtherSessions(userId, currentSessionToken) {
        return await prisma.session.deleteMany({
            where: {
                userId: userId,
                token: { not: currentSessionToken },
                expiresAt: { gt: new Date() }
            }
        });
    };

    // Nettoyer les sessions expirées
    static async cleanupExpiredSessions() {
        return await prisma.session.deleteMany({
            where: {
                expiresAt: { lt: new Date() }
            }
        });
    }

    static async isNewDevice(userId, currentSession) {
        // Récupérer les sessions des 90 derniers jours
        const recentSessions = await prisma.session.findMany({
            where: {
                userId: userId,
                createdAt: {
                    gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) // 90 jours
                },
                isRevoked: false
            },
            select: {
                deviceType: true,
                browser: true,
                os: true,
                userAgent: true
            }
        });

        if (recentSessions.length === 0) {
            return true; // Première connexion
        }

        // Créer une signature unique pour le device actuel
        const currentDeviceSignature = createDeviceSignature(currentSession);

        // Vérifier si cette signature existe dans l'historique
        const isKnownDevice = recentSessions.some(session => {
            const sessionSignature = createDeviceSignature(session);
            return sessionSignature === currentDeviceSignature;
        });

        return !isKnownDevice;
    }
};

async function getLocationFromIP(ip) {
    // En production, utiliser un service comme ipapi.co ou ipgeolocation.io
    if (ip === '127.0.0.1' || ip === '::1') {
        return { country: 'Local', city: 'Local' };
    }

    // Simulation - à remplacer par un vrai service
    const locations = ['France', 'USA', 'Germany', 'UK', 'Canada'];
    const randomLocation = locations[Math.floor(Math.random() * locations.length)];

    return { country: randomLocation, city: 'Unknown' };
}

module.exports = SessionService;