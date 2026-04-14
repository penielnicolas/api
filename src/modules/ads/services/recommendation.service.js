const { prisma } = require("../../../config/database");

class RecommendationService {
    // 🔢 Poids pour chaque type d'interaction
    static INTERACTION_WEIGHTS = {
        SEARCH: 1.0,
        VIEW: 0.8,
        CLICK: 1.2,
        LIKE: 1.5,
        SAVE: 2.0,
        SHARE: 1.8,
        MESSAGE: 2.5,
        PURCHASE: 3.0
    };

    // 🎯 Catégories prioritaires
    static CATEGORY_BOOST = {
        'immobilier': 1.3,
        'vehicules': 1.2,
        'emploi': 1.4,
        'electronique': 1.1
    };

    // 🚀 Algorithme principal de recommandation
    static async getPersonalizedRecommendations(userId, limit = 20) {
        try {
            console.log(`🎯 Génération recommandations pour l'utilisateur ${userId}`);

            // 1. Récupérer le profil utilisateur et son historique
            const userProfile = await this.getUserProfile(userId);
            const userHistory = await this.getUserHistory(userId);

            if (!userHistory.hasActivity) {
                // Fallback: recommandations populaires
                return await this.getPopularAds(limit);
            }

            // 2. Calculer les scores de similarité
            const candidateAds = await this.getCandidateAds(userProfile, limit * 3);
            const scoredAds = await this.scoreAds(candidateAds, userProfile, userHistory);

            // 3. Trier et filtrer
            const recommendations = this.rankAndFilter(scoredAds, limit);

            // 4. Logger les recommandations
            await this.logRecommendations(userId, recommendations);

            return recommendations;
        } catch (error) {
            console.error('❌ Erreur recommandations:', error);
            // Fallback aux annonces populaires
            return await this.getPopularAds(limit);
        }
    };

    static async getUserProfile(userId) {
        const [user, views, clicks, shares, reactions] = await Promise.all([
            prisma.user.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    address: true,
                    searchHistory: {
                        orderBy: { createdAt: 'desc' },
                        take: 50,
                        select: { query: true, createdAt: true }
                    }
                }
            }),
            prisma.adView.findMany({
                where: { userId: userId },
            }),
            prisma.adClick.findMany({
                where: { userId: userId }
            }),
            prisma.adShare.findMany({
                where: { userId: userId }
            }),
            prisma.adReaction.findMany({
                where: { userId: userId }
            })
        ]);

        // Extraire les préférences
        const preferences = this.extractUserPreferences(views, clicks, shares, reactions, user.searchHistory);

        return {
            userId,
            address: user.address,
            preferences,
            recentSearches: user.searchHistory,
            views,
            clicks,
            shares,
            reactions
        }
    };

    // 📊 Historique utilisateur
    static async getUserHistory(userId) {
        const last30Days = new Date();
        last30Days.setDate(last30Days.getDate() - 30);

        const [views, clicks, shares, reactions, searchHistory] = await Promise.all([
            prisma.adView.findMany({
                where: {
                    userId,
                    createdAt: { gte: last30Days }
                },
                include: {
                    ad: {
                        include: {
                            category: true,
                        }
                    }
                }
            }),
            prisma.adClick.findMany({
                where: {
                    userId,
                    createdAt: { gte: last30Days }
                },
                include: {
                    ad: {
                        include: {
                            category: true,
                        }
                    }
                }
            }),
            prisma.adShare.findMany({
                where: {
                    userId,
                    createdAt: { gte: last30Days }
                },
                include: {
                    ad: {
                        include: {
                            category: true,
                        }
                    }
                }
            }),
            prisma.adReaction.findMany({
                where: {
                    userId,
                    createdAt: { gte: last30Days }
                },
                include: {
                    ad: {
                        include: {
                            category: true,
                        }
                    }
                }
            }),
            prisma.searchHistory.findMany({
                where: {
                    userId,
                    createdAt: { gte: last30Days }
                },
                orderBy: { createdAt: 'desc' }
            })
        ]);

        const interactions = {
            ...views,
            ...clicks,
            ...shares,
            ...reactions,
        };

        return {
            interactions: interactions,
            searches: searchHistory,
            hasActivity: interactions.length > 0 || searchHistory.length > 0
        };
    }
};

module.exports = new RecommendationService();