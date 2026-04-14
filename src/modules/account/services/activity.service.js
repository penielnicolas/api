const { prisma } = require("../../../config/database");

class ActivityService {
    async get(userId, limit = 50) {
        try {
            const activities = await prisma.myActivity.findMany({
                where: { userId },
                orderBy: { timestamp: 'desc' },
                take: limit,
                select: {
                    id: true,
                    domain: true,
                    pageTitle: true,
                    pageUrl: true,
                    pagePath: true,
                    timestamp: true,
                    ipAddress: true,
                    userAgent: true,
                    location: true,
                    deviceInfo: true
                }
            });

            return activities;
        } catch (error) {
            console.error('❌ Error fetching activities:', error);
            return [];
        }
    };

    async track(userId, pageData, technicalData = {}, req) {
        try {
            // Validation des données d'entrée
            if (!userId) {
                console.error('❌ User ID is required for tracking');
                return null;
            }

            // Extraire le domaine
            const domain = this.extractDomain(pageData?.pageUrl);

            // S'assurer que le domaine est une chaîne
            const safeDomain = typeof domain === 'string' ? domain :
                domain ? String(domain) : 'unknown';

            // Récupérer TOUTES les données techniques côté backend
            const techData = await this.getCompleteTechnicalData(technicalData.userAgent);

            // Vérifier doublon récent
            const recentActivity = await prisma.myActivity.findFirst({
                where: {
                    userId,
                    pagePath: pageData?.pagePath,
                    timestamp: {
                        gte: new Date(Date.now() - 5 * 60 * 1000) // 5 mins
                    }
                }
            });

            if (recentActivity) {
                console.log(`🔄 Activity skipped (duplicate): ${pageData.pageTitle || 'Unknown'}`);
                return recentActivity;
            }

            // Préparer les données pour Prisma
            const activityData = {
                userId,
                domain: safeDomain,
                pageTitle: pageData.pageTitle?.substring(0, 255) || 'Unknown Page', // Limiter la longueur
                pageUrl: pageData.pageUrl?.substring(0, 500) || '', // Limiter la longueur
                pagePath: pageData.pagePath?.substring(0, 200) || '/', // Limiter la longueur
                ipAddress: techData.ipAddress || req.ip || null, // Utiliser l'IP de la requête
                userAgent: technicalData.userAgent?.substring(0, 500) || '', // Limiter la longueur
                location: techData.location || null,
                deviceInfo: techData.deviceInfo || null,
                timestamp: new Date()
            };

            // Créer l'activité
            const activity = await prisma.myActivity.create({
                data: activityData
            });

            console.log(`📊 Activity tracked for user ${userId}: ${activityData.pageTitle}`);
            return activity;
        } catch (error) {
            console.error('❌ Error tracking activity:', {
                error: error.message,
                userId,
                pageTitle: pageData?.pageTitle
            });
            return null;
        }
    }

    // Supprimer une activité
    async delete(userId, activityId) {
        try {
            // Vérifier que l'activité appartient bien à l'utilisateur
            const activity = await prisma.myActivity.findFirst({
                where: {
                    id: activityId,
                    userId: userId
                }
            });

            if (!activity) {
                throw new Error('Activity not found or access denied');
            }

            await prisma.myActivity.delete({
                where: { id: activityId }
            });

            return true;
        } catch (error) {
            console.error('❌ Error deleting activity:', error);
            throw error;
        }
    };

    // Supprimer toutes les activités d'un utilisateur
    async clear(userId) {
        try {
            await prisma.myActivity.deleteMany({
                where: { userId }
            });
            return true;
        } catch (error) {
            console.error('❌ Error clearing activities:', error);
            throw error;
        }
    }

    async export(userId, activityId) {
        // Vérifier que l'activité appartient à l'utilisateur
        const activity = await prisma.myActivity.findFirst({
            where: {
                id: activityId,
                userId: userId
            },
            include: {
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                        emails: true,
                        phones: true
                    }
                }
            }
        });

        if (!activity) {
            throw new Error('Activité non trouvée');
        }

        // Préparer les données pour l'export
        const exportData = {
            metadata: {
                exportDate: new Date().toISOString(),
                exportType: 'single_activity',
                activityId: activity.id
            },
            activity: {
                id: activity.id,
                domain: activity.domain,
                pageTitle: activity.pageTitle,
                pageUrl: activity.pageUrl,
                pagePath: activity.pagePath,
                timestamp: activity.timestamp,
                technicalData: {
                    ipAddress: activity.ipAddress,
                    userAgent: activity.userAgent,
                    location: activity.location,
                    deviceInfo: activity.deviceInfo
                }
            },
            user: {
                id: activity.user.id,
                firstName: activity.user.firstName,
                lastName: activity.user.lastName,
                email: activity.user.emails.find(e => e.types.includes('PRIMARY'))?.email || null,
                phone: activity.user.phones.find(p => p.types.includes('PRIMARY'))?.phone || null
            }
        };

        return exportData;
    };

    async exportAll(userId, password) {
        // Vérifier le mot de passe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { password: true } // Assurez-vous que le champ password est hashé
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Vérifier le mot de passe (vous aurez besoin de votre fonction de comparaison)
        const isPasswordValid = await comparePassword(password, user.password);
        if (!isPasswordValid) {
            throw new Error('Mot de passe incorrect');
        }
    };

    // Extraction de domaine ultra simple
    async extractDomain(url) {
        try {
            // Pour les URLs locales en développement
            if (url.includes('localhost')) return 'localhost';

            // Pour les URLs de production
            if (url.includes('adscity.net')) return 'adscity.net';

            // Fallback basique
            const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:\/\n?]+)/);
            return match ? match[1] : 'unknown';

        } catch {
            return 'unknown';
        }
    };

    // Récupérer toutes les données techniques côté backend
    async getCompleteTechnicalData(userAgentFromFrontend = '') {
        try {
            // 1. Adresse IP (depuis la requête HTTP)
            // Note: Dans votre controller, vous aurez accès à req.ip
            const ipAddress = await this.getIPAddress();

            // 2. Géolocalisation basée sur IP
            const location = await this.getLocationFromIP(ipAddress);

            // 3. Informations device depuis userAgent
            const deviceInfo = this.parseUserAgent(userAgentFromFrontend);

            return {
                ipAddress,
                location,
                deviceInfo
            };
        } catch (error) {
            console.error('❌ Error getting complete technical data:', error);
            return {
                ipAddress: null,
                location: null,
                deviceInfo: null
            };
        }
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
};

module.exports = new ActivityService();