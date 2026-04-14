const { prisma } = require("../../../config/database");

class UserService {
    /**
    * Enregistre un log d'activité et analyse son niveau de risque
    * @param {string} userId - ID de l'utilisateur concerné
    * @param {string} action - Type d'action (ex: SIGNIN, SIGNUP, PASSWORD_RESET, etc.)
    * @param {string} description - Description lisible de l'activité
    * @param {object} req - Objet `request` Express (pour ip & userAgent)
    */
    async log(userId, activityType, description, deviceInfo, req = null) {
        try {

            // 2. Géolocalisation basée sur IP
            const location = await this.getLocationFromIP(deviceInfo?.ip);


            // Étape 1 : Créer le log
            const log = await prisma.userActivity.create({
                data: {
                    userId,
                    activityType,
                    description,
                    ipAddress: deviceInfo.ip,
                    userAgent: deviceInfo.userAgent,
                    deviceInfo,
                    metadata: location
                }
            });

            // Étape 2 : Analyser le risque
            const analysis = await this.analyzeSuspiciousActivity(userId, { ip, userAgent, action });

            if (analysis.risk !== "low") {
                // Étape 3 : Marquer le log comme suspect
                await prisma.activityLog.update({
                    where: { id: log.id },
                    data: {
                        riskLevel: analysis.risk,
                        riskReason: analysis.reason
                    }
                });

                // Étape 4 (optionnel) : Déclencher une alerte / email
                console.warn(`⚠️ Activité suspecte détectée pour l'utilisateur ${userId} :`, analysis);
            }

        } catch (error) {
            console.error("Erreur lors de la création ou de l'analyse du log :", error.message);
        }
    }

    /**
     * Analyse le niveau de risque d'une activité utilisateur
     * @param {string} userId - ID utilisateur
     * @param {object} context - Contexte de l'activité (ip, userAgent, action)
     * @returns {Promise<{ risk: "low" | "medium" | "high", reason: string }>}
     */
    async analyzeSuspiciousActivity(userId, context) {
        const { ip, userAgent, action } = context;

        let risk = "low";
        let reason = "Activité normale";

        try {
            // 📌 Récupérer les logs récents de cet utilisateur
            const recentLogs = await prisma.activityLog.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: 5
            });

            // --- Vérification 1 : IP / localisation ---
            if (ip) {
                const currentGeo = await this.getGeoLocation(ip);

                if (recentLogs.length > 0) {
                    const lastLog = recentLogs[0];
                    if (lastLog.ipAddress && lastLog.ipAddress !== ip) {
                        const lastGeo = await this.getGeoLocation(lastLog.ipAddress);
                        if (lastGeo.country !== currentGeo.country) {
                            risk = "high";
                            reason = `Connexion depuis un pays différent (${lastGeo.country} → ${currentGeo.country})`;
                        } else if (lastGeo.region !== currentGeo.region) {
                            risk = "medium";
                            reason = `Connexion depuis une région différente (${lastGeo.region} → ${currentGeo.region})`;
                        }
                    }
                }
            }

            // --- Vérification 2 : User-Agent ---
            if (recentLogs.length > 0 && userAgent) {
                const lastLog = recentLogs[0];
                if (lastLog.userAgent && lastLog.userAgent !== userAgent) {
                    risk = risk === "high" ? "high" : "medium";
                    reason = "Nouvel appareil ou navigateur détecté";
                }
            }

            // --- Vérification 3 : Activité sensible ---
            if (["PASSWORD_RESET", "EMAIL_CHANGE"].includes(action)) {
                if (risk === "low") {
                    risk = "medium";
                    reason = "Action sensible détectée";
                }
            }
        } catch (error) {
            console.error("Erreur lors de l'analyse de l'activité suspecte :", error.message);
        }

        return { risk, reason };
    }

    async getIPAddress() {
        try {
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            return data.ip;
        } catch {
            return 'unknown';
        }
    }

    async getLocationFromIP(ip) {
        try {
            if (ip === 'unknown' || ip === '127.0.0.1') {
                return { city: 'Local', country: 'Development' };
            }

            const response = await fetch(`https://ipapi.co/${ip}/json/`);
            const data = await response.json();

            return {
                city: data.city || 'Inconnu',
                country: data.country_name || 'Inconnu',
                region: data.region || 'Inconnu',
                timezone: data.timezone || 'Inconnu'
            };
        } catch {
            return null;
        }
    }

    async parseUserAgent(userAgent) {
        if (!userAgent) return { browser: 'Inconnu', os: 'Inconnu', device: 'Inconnu' };

        const ua = userAgent.toLowerCase();

        let browser = 'Inconnu';
        if (ua.includes('chrome')) browser = 'Chrome';
        else if (ua.includes('firefox')) browser = 'Firefox';
        else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
        else if (ua.includes('edge')) browser = 'Edge';

        let os = 'Inconnu';
        if (ua.includes('windows')) os = 'Windows';
        else if (ua.includes('mac')) os = 'macOS';
        else if (ua.includes('linux')) os = 'Linux';
        else if (ua.includes('android')) os = 'Android';
        else if (ua.includes('ios') || ua.includes('iphone')) os = 'iOS';

        let device = 'desktop';
        if (ua.includes('mobile')) device = 'mobile';
        else if (ua.includes('tablet')) device = 'tablet';

        return { browser, os, device };
    }

    async getGeoLocation(ip) {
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

    /**
 * Formate les statistiques rapides
 */

    async formatStats(user, analysis) {
        const verifiedEmails = user.emails.filter(email => email.verified).length;
        const verifiedPhones = user.phones.filter(phone => phone.verified).length;

        const now = new Date();
        const activeSessions = user.sessions.filter(session =>
            new Date(session.expiresAt) > now
        ).length;

        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);
        const recentActivities = user.securityLogs.filter(log =>
            new Date(log.timestamp) > last30Days
        ).length;

        return {
            verifiedEmails,
            verifiedPhones,
            totalSessions: activeSessions,
            recentActivities
        };
    };

    /**
 * Formate les sections de sécurité
 */
    async formatSections(user, analysis) {
        return {
            authentication: {
                title: "Authentification",
                items: [
                    {
                        id: 'primary-email',
                        label: 'Email principal vérifié',
                        description: 'Votre adresse email principale est vérifiée',
                        status: analysis.details.emails.primaryVerified ? 'enabled' : 'missing'
                    },
                    {
                        id: 'backup-email',
                        label: 'Email de secours',
                        description: 'Ajoutez un email de secours pour la récupération',
                        status: analysis.details.emails.verifiedCount > 1 ? 'enabled' : 'missing'
                    },
                    {
                        id: 'phone-verification',
                        label: 'Téléphone vérifié',
                        description: 'Numéro de téléphone pour la vérification',
                        status: analysis.details.phones.primaryVerified ? 'enabled' : 'missing'
                    },
                    {
                        id: 'password-strength',
                        label: 'Force du mot de passe',
                        description: 'Mot de passe fort et récent',
                        status: analysis.details.password.passwordAgeDays < 180 ? 'enabled' : 'review'
                    }
                ],
                status: this.getSectionStatus(['primary-email', 'phone-verification', 'password-strength'], analysis)
            },
            sessions: {
                title: "Sessions et Appareils",
                items: [
                    {
                        id: 'active-sessions',
                        label: 'Sessions actives',
                        description: `${analysis.details.sessions.activeCount} session(s) en cours`,
                        status: analysis.details.sessions.activeCount <= 5 ? 'active' : 'review'
                    },
                    {
                        id: 'suspicious-activity',
                        label: 'Activité suspecte',
                        description: 'Aucune activité suspecte détectée',
                        status: analysis.details.sessions.suspiciousCount === 0 ? 'active' : 'review'
                    },
                    {
                        id: 'recent-logins',
                        label: 'Connexions récentes',
                        description: 'Toutes les connexions sont légitimes',
                        status: analysis.details.activities.failedLoginAttempts === 0 ? 'active' : 'review'
                    }
                ],
                status: this.getSectionStatus(['active-sessions', 'suspicious-activity', 'recent-logins'], analysis)
            },
            security: {
                title: "Sécurité Avancée",
                items: [
                    {
                        id: '2fa',
                        label: 'Authentification à deux facteurs',
                        description: 'Protection supplémentaire pour votre compte',
                        status: 'missing' // À implémenter si vous avez la 2FA
                    },
                    {
                        id: 'recovery-codes',
                        label: 'Codes de récupération',
                        description: 'Codes pour accéder à votre compte en cas de problème',
                        status: 'missing'
                    },
                    {
                        id: 'security-alerts',
                        label: 'Alertes de sécurité',
                        description: 'Notifications pour les activités suspectes',
                        status: 'inactive'
                    }
                ],
                status: 'review'
            },
            privacy: {
                title: "Confidentialité",
                items: [
                    {
                        id: 'data-export',
                        label: 'Export des données',
                        description: 'Téléchargez une copie de vos données',
                        status: 'inactive'
                    },
                    {
                        id: 'account-activity',
                        label: 'Historique des activités',
                        description: 'Consultez toutes les activités de votre compte',
                        status: 'active'
                    },
                    {
                        id: 'third-party-apps',
                        label: 'Applications tierces',
                        description: 'Gérez les applications connectées à votre compte',
                        status: user.securityLogs.length > 0 ? 'review' : 'inactive'
                    }
                ],
                status: 'active'
            }
        };
    };

    /**
 * Détermine le statut d'une section basé sur ses items
 */
    async getSectionStatus(itemIds, analysis) {
        const section = this.formatSections({}, analysis).authentication; // Référence pour les items

        let hasMissing = false;
        let hasReview = false;

        itemIds.forEach(itemId => {
            const item = section.items.find(i => i.id === itemId);
            if (item) {
                if (item.status === 'missing') hasMissing = true;
                if (item.status === 'review') hasReview = true;
            }
        });

        if (hasMissing) return 'needs-attention';
        if (hasReview) return 'needs-review';
        return 'secure';
    };

    /**
 * Formate la dernière activité
 */
    async formatLastActivity(securityLogs) {
        if (!securityLogs || securityLogs.length === 0) {
            return 'Aucune activité récente';
        }

        const lastActivity = securityLogs[0].timestamp;
        const now = new Date();
        const diffMs = now - new Date(lastActivity);
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 60) {
            return `Il y a ${diffMins} minute${diffMins > 1 ? 's' : ''}`;
        } else if (diffHours < 24) {
            return `Il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
        } else {
            return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
        }
    };
};

module.exports = new UserService();