const { prisma } = require('../../../config/database');

class SessionService {
    // Créer une session avec analyse de sécurité
    async createSession(userId, deviceInfo, token, expiry) {
        const { userAgent, browser, device, ip, isBot, isTablet, os, deviceFingerprintId = null } = deviceInfo;
        console.log("Creating session with device info:", deviceInfo);

        const locationInfo = await this.getLocationFromIP(ip);

        const session = await prisma.session.create({
            data: {
                userId: userId,
                token: token,
                expiresAt: expiry,
                userAgent: userAgent,
                ipAddress: ip,
                deviceType: device,
                deviceFingerprintId: deviceFingerprintId,
                browser: browser,
                os: os,
                location: locationInfo?.country,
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

        // Vérifier si c'est un nouvel appareil (basé sur deviceFingerprint)
        const isNewDevice = deviceFingerprintId ?
            await this.isNewDeviceForUser(userId, deviceFingerprintId) : true;

        return {
            session,
            isNewDevice,
        };
    };

    async isNewDeviceForUser(userId, deviceFingerprintId) {
        const existingSessions = await prisma.session.count({
            where: {
                userId,
                deviceFingerprintId,
                createdAt: {
                    gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 derniers jours
                }
            }
        });

        return existingSessions === 0;
    }

    // Récupérer les sessions actives avec analyse
    async getUserSessions(userId) {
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
    async detectSuspiciousActivity(userId, currentSession) {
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
    async revokeSession(sessionId, userId) {
        return await prisma.session.deleteMany({
            where: {
                id: sessionId,
                userId: userId // Sécurité : s'assurer que l'user possède la session
            }
        });
    };

    // Terminer toutes les sessions sauf la current
    async revokeOtherSessions(userId, currentSessionToken) {
        return await prisma.session.deleteMany({
            where: {
                userId: userId,
                token: { not: currentSessionToken },
                expiresAt: { gt: new Date() }
            }
        });
    };

    // Nettoyer les sessions expirées
    async cleanupExpiredSessions() {
        return await prisma.session.deleteMany({
            where: {
                expiresAt: { lt: new Date() }
            }
        });
    }

    async isNewDevice(userId, currentSession) {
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
        const currentDeviceSignature = await this.createDeviceSignature(currentSession);

        // Vérifier si cette signature existe dans l'historique
        const isKnownDevice = recentSessions.some(async (session) => {
            const sessionSignature = await this.createDeviceSignature(session);
            return sessionSignature === currentDeviceSignature;
        });

        return !isKnownDevice;
    }

    async extractMajorVersion(userAgent) {
        if (!userAgent) return null;

        const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
        if (chromeMatch) return `chrome_${chromeMatch[1]}`;

        const firefoxMatch = userAgent.match(/Firefox\/(\d+)/);
        if (firefoxMatch) return `firefox_${firefoxMatch[1]}`;

        const safariMatch = userAgent.match(/Safari\/(\d+)/);
        if (safariMatch) return `safari_${safariMatch[1]}`;

        return null;
    };

    async createDeviceSignature(session) {
        const components = [
            session?.deviceType,
            session?.browser,
            session?.os,
            this.extractMajorVersion(session?.userAgent)
        ].filter(Boolean).join('|');

        return components.toLowerCase();
    };

    async getLocationFromIP(ip) {
        console.log('IP Address ', ip)
        // En production, utiliser un service comme ipapi.co ou ipgeolocation.io
        if (ip === '127.0.0.1' || ip === '::1') {
            return { country: 'Local', city: 'Local' };
        }

        try {
            const response = await fetch(`https://ipwho.is/${ip}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            // Vérifie si la requête est un succès
            if (!result.success) {
                console.warn("IP lookup failed:", result.message || result);
                return null;
            }

            console.log("Data from ipwho.is:", result);

            return {
                city: result.city,
                region: result.region,
                country: result.country,
                continent: result.continent,
            };
        } catch (error) {
            console.error("Erreur lors de la récupération de la localisation :", error);
            return null;
        }
    }
};

module.exports = new SessionService();