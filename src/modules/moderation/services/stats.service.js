const { prisma } = require("../../../config/database");
const { ROLES } = require("../../../utils/roles");

class StatsService {
    async getStats() {
        const [adsStats, usersStats, supportStats] = await Promise.all([
            // Statistiques annonces
            prisma.ad.aggregate({
                _count: { id: true },
                where: { status: 'PENDING' }
            }),

            // Statistiques utilisateurs
            prisma.user.aggregate({
                _count: { id: true },
                where: { isBanned: true }
            }),

            // Statistiques support
            prisma.helpArticle.aggregate({
                _count: { id: true },
                where: { status: 'DRAFT' }
            })
        ]);

        return {
            adsStats,
            usersStats,
            supportStats
        }
    };

    async getDashboard(role) {
        const data = {
            pendingAds: [],
            reportedUsers: [],
            draftArticles: [],
            generalStats: {}
        };

        // Charger seulement les données pertinentes selon le rôle
        if ([ROLES.AD_MODERATOR, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
            data.pendingAds = await prisma.ad.findMany({
                where: { status: 'PENDING' },
                take: 10,
                include: {
                    user: { select: { firstName: true, lastName: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
        }

        if ([ROLES.USER_MODERATOR, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
            data.reportedUsers = await prisma.user.findMany({
                where: { isReported: true },
                take: 10,
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    emails: true,
                    reportReason: true,
                    reportedAt: true
                }
            });
        }

        if ([ROLES.SUPPORT_AGENT, , ROLES.SUPPORT_MANAGER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
            data.draftArticles = await prisma.helpArticle.findMany({
                where: { status: 'DRAFT' },
                take: 10,
                select: {
                    id: true,
                    title: true,
                    excerpt: true,
                    updatedAt: true
                }
            });
        }

        // Statistiques générales
        data.generalStats = {
            pendingAdsCount: await prisma.ad.count({ where: { status: 'PENDING' } }),
            reportedUsersCount: await prisma.user.count({ where: { isReported: true } }),
            draftArticlesCount: await prisma.helpArticle.count({ where: { status: 'DRAFT' } }),
            todayActions: await getTodayActionsCount()
        };

        return data;
    };
};

async function getTodayActionsCount() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return prisma.moderationLog.count({
        where: {
            createdAt: {
                gte: today
            }
        }
    });
}

module.exports = new StatsService();