const { prisma } = require("../config/database");
const { createDeviceSignature } = require("../utils/device.utils");

class DeviceTrustService {
    static async analyzeDeviceTrust(userId, currentSession) {
        const recentSessions = await prisma.session.findMany({
            where: {
                userId: userId,
                createdAt: {
                    gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) // 180 jours
                },
                isRevoked: false
            },
            orderBy: { createdAt: 'desc' },
            take: 50 // Dernières 50 sessions
        });

        if (recentSessions.length === 0) {
            return {
                isNewDevice: true,
                trustScore: 0,
                confidence: 'LOW',
                factors: ['first_connection']
            };
        }

        const currentSignature = createDeviceSignature(currentSession);
        let trustScore = 0;
        const factors = [];

        const exactMatches = recentSessions.filter(session =>
            createDeviceSignature(session) === currentSignature
        );

        if (exactMatches.length > 0) {
            trustScore += 60;
            factors.push('known_device');

            // Bonus pour les devices fréquemment utilisés
            if (exactMatches.length > 5) {
                trustScore += 20;
                factors.push('frequent_device');
            }
        }

        // 2. Vérifier la localisation
        const locationMatches = recentSessions.filter(session =>
            session.location === currentSession.location
        );

        if (locationMatches.length > 0) {
            trustScore += 15;
            factors.push('known_location');
        } else {
            trustScore -= 10;
            factors.push('new_location');
        }

        // 3. Vérifier le fuseau horaire (basé sur l'heure de connexion)
        const currentHour = new Date().getHours();
        const usualHours = recentSessions.map(s => new Date(s.createdAt).getHours());
        const hourDeviation = Math.min(...usualHours.map(h => Math.abs(h - currentHour)));

        if (hourDeviation <= 4) {
            trustScore += 10;
            factors.push('usual_time');
        } else {
            trustScore -= 5;
            factors.push('unusual_time');
        }

        // 4. Vérifier la fréquence des nouvelles sessions
        const newDevicesLastMonth = recentSessions.filter(session =>
            new Date(session.createdAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) &&
            session.deviceType !== currentSession.deviceType
        ).length;

        if (newDevicesLastMonth > 3) {
            trustScore -= 15;
            factors.push('frequent_new_devices');
        }

        // Déterminer le niveau de confiance
        let confidence = 'LOW';
        if (trustScore >= 70) confidence = 'HIGH';
        else if (trustScore >= 40) confidence = 'MEDIUM';

        return {
            isNewDevice: exactMatches.length === 0,
            trustScore: Math.max(0, Math.min(100, trustScore)),
            confidence: confidence,
            factors: factors,
            matchingSessions: exactMatches.length,
            totalSessions: recentSessions.length
        };
    }
};

module.exports = DeviceTrustService;