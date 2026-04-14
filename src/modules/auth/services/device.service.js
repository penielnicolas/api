const { prisma } = require("../../../config/database");
const SessionService = require("./session.service");

class DeviceService {
    async analyzeDeviceFingerprint(userId, deviceFingerprint, deviceInfo) {
        const { hash, deviceSalt } = deviceFingerprint;

        // 1. Validation de base
        if (!hash || hash.length !== 64) {
            return {
                isBlocked: false,
                isSuspicious: true,
                requiresVerification: true,
                reason: 'Fingerprint invalide'
            };
        }

        // 2. Vérifier si ce fingerprint est déjà enregistré
        const existingFingerprint = await prisma.deviceFingerprint.findUnique({
            where: {
                userId_fingerprintHash: {
                    userId,
                    fingerprintHash: hash
                }
            }
        });

        // 3. Si c'est un fingerprint connu
        if (existingFingerprint) {
            // Vérifier s'il est bloqué
            if (existingFingerprint.isBlocked) {
                return {
                    isBlocked: true,
                    reason: 'Appareil bloqué pour sécurité'
                };
            }

            // Mettre à jour le timestamp
            await prisma.deviceFingerprint.update({
                where: { id: existingFingerprint.id },
                data: { isTrusted: true, lastSeen: new Date() }
            });

            return {
                isKnown: true,
                trustScore: existingFingerprint.trustScore,
                requiresVerification: existingFingerprint.trustScore < 30,
                deviceRecordId: existingFingerprint.id
            };
        }

        // 4. Nouveau fingerprint - analyse de sécurité
        const securityCheck = await this.performSecurityChecks(userId, hash, deviceInfo, deviceInfo?.ip);

        return {
            isKnown: false,
            isNew: true,
            requiresVerification: securityCheck.requiresVerification,
            securityFlags: securityCheck.flags,
            riskScore: securityCheck.riskScore
        };
    };

    async upsertDeviceFingerprint(userId, deviceFingerprint, deviceInfo, analysis) {
        const { hash, deviceSalt } = deviceFingerprint;

        // Calculer le score initial
        let trustScore = 50; // Score de base

        if (analysis.isKnown) {
            // Appareil connu - augmenter le score
            trustScore = Math.min(100, analysis.trustScore + 10);
        } else {
            // Nouvel appareil - ajuster selon l'analyse de sécurité
            trustScore = Math.max(0, 50 - (analysis.riskScore || 0));

            // Bonus pour les appareils avec salt persistant
            if (deviceSalt && deviceSalt !== 'fallback') {
                trustScore += 5;
            }
        }

        // Vérifier si le fingerprint existe déjà
        const existing = await prisma.deviceFingerprint.findUnique({
            where: {
                userId_fingerprintHash: {
                    userId,
                    fingerprintHash: hash
                }
            }
        });

        if (existing) {
            // Mettre à jour
            return await prisma.deviceFingerprint.update({
                where: { id: existing.id },
                data: {
                    lastSeen: new Date(),
                    trustScore: trustScore,
                    metadata: {
                        ...(existing.metadata || {}),
                        lastLogin: new Date().toISOString(),
                        lastIp: deviceInfo.ip,
                        deviceInfo: deviceInfo
                    }
                }
            });
        }

        // Créer un nouveau fingerprint
        return await prisma.deviceFingerprint.create({
            data: {
                userId,
                fingerprintHash: hash,
                deviceSalt: deviceSalt,
                trustScore: trustScore,
                rawData: deviceInfo,
                metadata: {
                    firstSeen: new Date().toISOString(),
                    firstIp: deviceInfo.ip,
                    deviceInfo: deviceInfo,
                    userAgent: deviceInfo?.userAgent,
                    analysis: analysis
                }
            }
        });
    };

    async performSecurityChecks(userId, fingerprintHash, deviceInfo, ipAddress) {
        const flags = [];
        let riskScore = 0;

        // 1. Vérifier les tentatives récentes avec ce fingerprint
        const recentAttempts = await prisma.userActivity.count({
            where: {
                userId,
                activityType: 'SIGNIN_ATTEMPT',
                createdAt: {
                    gte: new Date(Date.now() - 15 * 60 * 1000) // 15 dernières minutes
                },
                metadata: {
                    path: ['deviceFingerprint'],
                    equals: fingerprintHash
                }
            }
        });

        if (recentAttempts > 3) {
            flags.push('multiple_attempts');
            riskScore += 20;
        }

        // 2. Vérifier si ce fingerprint est utilisé par d'autres utilisateurs
        const otherUsers = await prisma.deviceFingerprint.findMany({
            where: {
                fingerprintHash: fingerprintHash,
                userId: { not: userId }
            },
            take: 5
        });

        if (otherUsers.length > 0) {
            flags.push('shared_device');
            riskScore += 30;

            // Enregistrer l'activité suspecte
            await prisma.suspiciousActivity.create({
                data: {
                    userId,
                    fingerprintHash,
                    ipAddress,
                    activityType: 'SHARED_DEVICE',
                    details: {
                        otherUserIds: otherUsers.map(u => u.userId),
                        count: otherUsers.length
                    }
                }
            });
        }

        // 3. Vérifier la localisation
        if (deviceInfo?.timezone) {
            const userTimezone = await this.getUserPreferredTimezone(userId);
            if (userTimezone && deviceInfo.timezone !== userTimezone) {
                flags.push('timezone_mismatch');
                riskScore += 10;
            }
        }

        // 4. Vérifier si c'est un bot
        if (deviceInfo?.isBot) {
            flags.push('bot_detected');
            riskScore += 50;
        }

        return {
            requiresVerification: riskScore > 40 || flags.length > 0,
            flags,
            riskScore
        };
    };

    async getUserPreferredTimezone(userId) {
        // Récupérer le fuseau horaire le plus utilisé par l'utilisateur
        const sessions = await prisma.session.findMany({
            where: { userId },
            select: { deviceInfo: true },
            orderBy: { createdAt: 'desc' },
            take: 10
        });

        const timezones = sessions
            .map(s => s.deviceInfo?.timezone)
            .filter(tz => tz);

        if (timezones.length === 0) return null;

        // Retourner le fuseau horaire le plus fréquent
        const freq = {};
        timezones.forEach(tz => {
            freq[tz] = (freq[tz] || 0) + 1;
        });

        return Object.keys(freq).reduce((a, b) => freq[a] > freq[b] ? a : b);
    };

    async analyzeDeviceTrust(userId, currentSession) {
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

        const currentSignature = await SessionService.createDeviceSignature(currentSession);
        let trustScore = 0;
        const factors = [];

        const exactMatches = recentSessions.filter(async (session) =>
            await SessionService.createDeviceSignature(session) === currentSignature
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
            session?.location === currentSession?.location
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
            session?.deviceType !== currentSession?.deviceType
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

module.exports = new DeviceService();