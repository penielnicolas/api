const { prisma } = require("../../../config/database");

class SecurityService {
    constructor() {
        this.suspiciousActivityThresholds = {
            MULTIPLE_ATTEMPTS: 3, // 3 tentatives en 15 min
            SHARED_DEVICE: 1,     // 1 autre utilisateur
            UNUSUAL_LOCATION: 500, // 500km de distance
            BOT_DETECTION: 1      // 1 bot détecté
        };
    }

    /**
     * Récupère l'état de sécurité complet de l'utilisateur
     * pour la page de checkup de sécurité
     */
    async getSecurityCheckup(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                emails: {
                    where: { types: { has: 'PRIMARY' } },
                    take: 1
                },
                phones: {
                    where: { types: { has: 'PRIMARY' } },
                    take: 1
                },
                security: true,
                createdAt: true,
                activities: {
                    where: {
                        OR: [
                            { activityType: 'SIGNIN' },
                            { activityType: 'PASSWORD_CHANGE' },
                            { activityType: 'SECURITY_UPDATE' }
                        ]
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 10
                },
                sessions: {
                    where: { expiresAt: { gt: new Date() } },
                    orderBy: { createdAt: 'desc' }
                },
                deviceFingerprint: {
                    orderBy: { lastSeen: 'desc' },
                    take: 5
                }
            }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Extraire les données
        const primaryEmail = user.emails.length > 0 ? user.emails[0] : null;
        const primaryPhone = user.phones.length > 0 ? user.phones[0] : null;
        const securityData = user.security || {};

        // Vérifier les points de sécurité
        const securityChecks = [
            this.checkEmailVerification(primaryEmail),
            this.checkPhoneVerification(primaryPhone),
            this.checkTwoFactorAuth(securityData),
            this.checkBackupEmail(securityData),
            this.checkBackupPhone(securityData),
            this.checkPasswordAge(securityData, user.createdAt),
            this.checkRecentDevices(user.deviceFingerprint),
            this.checkActiveSessions(user.sessions)
        ];

        const checks = securityChecks;

        // Calculer le score de sécurité
        const completedChecks = checks.filter(check => check.completed).length;
        const totalChecks = checks.length;
        const securityScore = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

        return {
            userId: user.id,
            email: primaryEmail ? primaryEmail.email : 'Non défini',
            securityScore,
            checks,
            recommendations: this.generateRecommendations(checks),
            recentActivities: user.activities,
            recentDevices: user.deviceFingerprint,
            activeSessions: user.sessions,
            accountAge: Math.floor((new Date() - user.createdAt) / (1000 * 60 * 60 * 24))
        };
    }

    checkEmailVerification(email) {
        const hasEmail = !!email;
        const isVerified = hasEmail && email.verified;

        return {
            id: 'email_verification',
            title: 'Email vérifié',
            description: hasEmail
                ? (isVerified ? 'Votre adresse email est vérifiée' : 'Email non vérifié')
                : 'Aucun email principal défini',
            completed: isVerified,
            required: true,
            action: !hasEmail ? 'add_email' : (!isVerified ? 'verify_email' : null),
            points: isVerified ? 20 : 0,
            details: {
                email: hasEmail ? email.email : null,
                verified: isVerified,
                verifiedAt: email?.verifiedAt
            }
        };
    }

    checkPhoneVerification(phone) {
        const hasPhone = !!phone;
        const isVerified = hasPhone && phone.verified;

        return {
            id: 'phone_verification',
            title: 'Téléphone vérifié',
            description: hasPhone
                ? (isVerified ? 'Votre numéro de téléphone est vérifié' : 'Téléphone non vérifié')
                : 'Aucun téléphone principal défini',
            completed: isVerified,
            required: false,
            action: !hasPhone ? 'add_phone' : (!isVerified ? 'verify_phone' : null),
            points: isVerified ? 20 : 0,
            details: {
                phone: hasPhone ? phone.phone : null,
                verified: isVerified,
                verifiedAt: phone?.verifiedAt
            }
        };
    }

    checkTwoFactorAuth(securityData) {
        const has2FA = securityData.twoFactorEnabled || false;

        return {
            id: 'two_factor_auth',
            title: 'Authentification à deux facteurs',
            description: has2FA
                ? '2FA est activée sur votre compte'
                : 'Protégez votre compte avec 2FA',
            completed: has2FA,
            required: false,
            action: !has2FA ? 'enable_2fa' : null,
            points: has2FA ? 30 : 0,
            details: {
                enabled: has2FA,
                method: securityData.twoFactorMethod || 'none'
            }
        };
    }

    checkBackupEmail(securityData) {
        const hasBackupEmail = !!securityData.backupEmail;

        return {
            id: 'backup_email',
            title: 'Email de récupération',
            description: hasBackupEmail
                ? 'Email de secours configuré'
                : 'Ajoutez un email de secours',
            completed: hasBackupEmail,
            required: false,
            action: !hasBackupEmail ? 'add_backup_email' : null,
            points: hasBackupEmail ? 15 : 0,
            details: {
                email: securityData.backupEmail || null
            }
        };
    }

    checkBackupPhone(securityData) {
        const hasBackupPhone = !!securityData.backupPhone;

        return {
            id: 'backup_phone',
            title: 'Numéro de récupération',
            description: hasBackupPhone
                ? 'Numéro de secours configuré'
                : 'Ajoutez un numéro de secours',
            completed: hasBackupPhone,
            required: false,
            action: !hasBackupPhone ? 'add_backup_phone' : null,
            points: hasBackupPhone ? 15 : 0,
            details: {
                phone: securityData.backupPhone || null
            }
        };
    }

    checkPasswordAge(securityData, accountCreatedAt) {
        const passwordAgeDays = securityData.lastPasswordChange
            ? Math.floor((new Date() - new Date(securityData.lastPasswordChange)) / (1000 * 60 * 60 * 24))
            : Math.floor((new Date() - new Date(accountCreatedAt)) / (1000 * 60 * 60 * 24));

        const isRecent = passwordAgeDays < 90; // Moins de 3 mois

        return {
            id: 'password_age',
            title: 'Mot de passe récent',
            description: `Votre mot de passe a ${passwordAgeDays} jours`,
            completed: isRecent,
            required: false,
            action: !isRecent ? 'change_password' : null,
            points: isRecent ? 10 : 0,
            details: { days: passwordAgeDays }
        };
    }

    checkRecentDevices(devices) {
        const hasRecentDevices = devices && devices.length > 0;

        return {
            id: 'device_monitoring',
            title: 'Appareils reconnus',
            description: hasRecentDevices
                ? `${devices.length} appareil(s) reconnu(s)`
                : 'Aucun appareil enregistré',
            completed: hasRecentDevices,
            required: false,
            action: null,
            points: hasRecentDevices ? 10 : 0,
            details: { deviceCount: devices.length }
        };
    }

    checkActiveSessions(sessions) {
        const hasMultipleSessions = sessions && sessions.length > 1;

        return {
            id: 'active_sessions',
            title: 'Sessions actives',
            description: `${sessions.length} session(s) active(s)`,
            completed: !hasMultipleSessions,
            required: false,
            action: hasMultipleSessions ? 'review_sessions' : null,
            points: !hasMultipleSessions ? 10 : 0,
            details: { sessionCount: sessions.length }
        };
    }

    generateRecommendations(checks) {
        const recommendations = [];

        checks.forEach(check => {
            if (!check.completed && check.action) {
                recommendations.push({
                    id: check.id,
                    title: check.title,
                    action: check.action,
                    priority: check.required ? 'high' : 'medium'
                });
            }
        });

        // Trier par priorité
        return recommendations.sort((a, b) => {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        });
    }

    // Les méthodes existantes restent...
    async analyzeLoginSecurity(userId, deviceFingerprintHash, deviceInfo, ipAddress) {
        const checks = [];

        // Exécuter toutes les vérifications en parallèle
        const [
            recentAttempts,
            sharedDevices,
            locationCheck,
            botCheck,
            velocityCheck
        ] = await Promise.all([
            this.checkRecentAttempts(userId, deviceFingerprintHash),
            this.checkSharedDevices(userId, deviceFingerprintHash),
            this.checkLocation(userId, ipAddress, deviceInfo?.timezone),
            this.checkBot(deviceInfo),
            this.checkLoginVelocity(userId)
        ]);

        checks.push(recentAttempts, sharedDevices, locationCheck, botCheck, velocityCheck);

        // Calculer le score de risque total
        const totalRiskScore = checks.reduce((sum, check) => sum + (check.riskScore || 0), 0);
        const flags = checks.flatMap(check => check.flags || []);

        // Déterminer si une vérification est nécessaire
        const requiresVerification = totalRiskScore > 40 || flags.length > 0;

        return {
            requiresVerification,
            flags,
            riskScore: totalRiskScore,
            securityLevel: this.getSecurityLevel(totalRiskScore),
            detailedChecks: checks
        };
    }

    async checkRecentAttempts(userId, fingerprintHash) {
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

        const attempts = await prisma.userLoginAttempt.count({
            where: {
                OR: [
                    { userId },
                    { fingerprintHash }
                ],
                attemptType: 'FAILED',
                createdAt: { gte: fifteenMinutesAgo }
            }
        });

        if (attempts >= this.suspiciousActivityThresholds.MULTIPLE_ATTEMPTS) {
            return {
                name: 'multiple_attempts',
                flags: ['multiple_attempts'],
                riskScore: 20,
                details: { attempts, threshold: this.suspiciousActivityThresholds.MULTIPLE_ATTEMPTS }
            };
        }

        return { name: 'multiple_attempts', riskScore: 0 };
    }

    async checkSharedDevices(userId, fingerprintHash) {
        const otherUsers = await prisma.deviceFingerprint.count({
            where: {
                fingerprintHash,
                userId: { not: userId }
            }
        });

        if (otherUsers > 0) {
            return {
                name: 'shared_device',
                flags: ['shared_device'],
                riskScore: 30,
                details: { sharedWith: otherUsers }
            };
        }

        return { name: 'shared_device', riskScore: 0 };
    }

    async checkLocation(userId, ipAddress, timezone) {
        try {
            if (ipAddress === 'unknown' || ipAddress === '127.0.0.1') {
                return { city: 'Local', country: 'Development', riskScore: 0 };
            }

            const response = await fetch(`https://ipapi.co/${ipAddress}/json/`);
            const data = await response.json();

            return {
                city: data.city || 'Inconnu',
                country: data.country_name || 'Inconnu',
                region: data.region || 'Inconnu',
                timezone: data.timezone || 'Inconnu',
                riskScore: 0
            };
        } catch {
            return null;
        }
    }

    checkBot(deviceInfo) {
        if (deviceInfo?.isBot) {
            return {
                name: 'bot_detection',
                flags: ['bot_detected'],
                riskScore: 50,
                details: { userAgent: deviceInfo.userAgent }
            };
        }

        return { name: 'bot_detection', riskScore: 0 };
    }

    async checkLoginVelocity(userId) {
        const lastLogin = await prisma.userActivity.findFirst({
            where: {
                userId,
                activityType: 'SIGNIN'
            },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true }
        });

        if (lastLogin) {
            const secondsSinceLastLogin = (Date.now() - lastLogin.createdAt.getTime()) / 1000;
            if (secondsSinceLastLogin < 10) {
                return {
                    name: 'login_velocity',
                    flags: ['rapid_successive_login'],
                    riskScore: 15,
                    details: { secondsSinceLastLogin }
                };
            }
        }

        return { name: 'login_velocity', riskScore: 0 };
    }

    getSecurityLevel(riskScore) {
        if (riskScore >= 70) return 'CRITICAL';
        if (riskScore >= 50) return 'HIGH';
        if (riskScore >= 30) return 'MEDIUM';
        if (riskScore >= 10) return 'LOW';
        return 'SAFE';
    }

    /**
     * Marque une recommandation comme complétée
     */
    async completeSecurityCheck(userId, checkId) {
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Enregistrer l'activité
        await prisma.userActivity.create({
            data: {
                userId,
                activityType: 'SECURITY_UPDATE',
                details: { checkId, action: 'completed' }
            }
        });

        return { success: true, message: 'Check de sécurité complété' };
    }
}

module.exports = new SecurityService();