const { prisma } = require("../config/database");

class ActivityTrackingService {

    // Version simplifiée du tracking
    static async trackPageView(userId, pageData, technicalData = {}) {
        const {
            pageTitle,
            pageUrl,
            pagePath
        } = pageData;

        try {
            const domain = this.extractDomain(pageUrl);

            // Récupérer TOUTES les données techniques côté backend
            const techData = await this.getCompleteTechnicalData(technicalData.userAgent);

            // Vérifier doublon récent
            const recentActivity = await prisma.myActivity.findFirst({
                where: {
                    userId,
                    pagePath,
                    timestamp: {
                        gte: new Date(Date.now() - 5 * 60 * 1000)
                    }
                }
            });

            if (recentActivity) {
                console.log(`🔄 Activity skipped (duplicate): ${pageTitle}`);
                return recentActivity;
            }

            // Créer l'activité
            const activity = await prisma.myActivity.create({
                data: {
                    userId,
                    domain,
                    pageTitle,
                    pageUrl,
                    pagePath,
                    ipAddress: techData.ipAddress,
                    userAgent: technicalData.userAgent, // Celui du frontend
                    location: techData.location,
                    deviceInfo: techData.deviceInfo,
                    timestamp: new Date()
                }
            });

            console.log(`📊 Activity tracked: ${pageTitle}`);
            return activity;

        } catch (error) {
            console.error('❌ Error tracking activity:', error);
            return null;
        }
    }

    // Récupérer toutes les données techniques côté backend
    static async getCompleteTechnicalData(userAgentFromFrontend = '') {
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

    static async getIPAddress() {
        try {
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            return data.ip;
        } catch {
            return 'unknown';
        }
    }

    static async getLocationFromIP(ip) {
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

    static parseUserAgent(userAgent) {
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

    // Extraction de domaine ultra simple
    static extractDomain(url) {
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
    }

    // Récupérer les activités récentes d'un utilisateur
    static async getUserActivities(userId, limit = 50) {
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
    }

    // Supprimer une activité
    static async deleteActivity(userId, activityId) {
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
    }

    // Supprimer toutes les activités d'un utilisateur
    static async clearUserActivities(userId) {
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
}

module.exports = ActivityTrackingService;