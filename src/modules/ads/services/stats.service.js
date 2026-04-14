const { prisma } = require("../../../config/database");

class StatsService {
    // ─── Plage de dates selon la période ─────────────────────────
    _getDateRange(period) {
        const now = new Date()
        const start = new Date(now)

        if (period === 'day') start.setHours(0, 0, 0, 0)
        if (period === 'week') start.setDate(now.getDate() - 7)
        if (period === 'month') start.setDate(now.getDate() - 30)

        // Période précédente (pour calculer les tendances)
        const prevEnd = new Date(start)
        const prevStart = new Date(start)
        const diffMs = now.getTime() - start.getTime()
        prevStart.setTime(start.getTime() - diffMs)

        return { start, end: now, prevStart, prevEnd }
    };

    // ─── Calcul de la variation % ────────────────────────────────
    _pctChange(current, previous) {
        if (!previous || previous === 0) return current > 0 ? 100 : 0
        return Math.round(((current - previous) / previous) * 100)
    }

    // Calcule la date de début en fonction de la période
    _getStartDate(period) {
        const now = new Date();
        switch (period) {
            case 'day':
                return new Date(now.setHours(0, 0, 0, 0));
            case 'week':
                return new Date(now.setDate(now.getDate() - 7));
            case 'month':
                return new Date(now.setMonth(now.getMonth() - 1));
            default:
                return new Date(now.setDate(now.getDate() - 7));
        }
    }

    // Formate une date pour le graphique (ex: "2025-03-13")
    _formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    async getAdsStats(userId, period = 'week') {

        const { start, end, prevStart, prevEnd } = this._getDateRange(period);

        // ── 1. Annonces du vendeur ────────────────────────────────
        const ads = await prisma.ad.findMany({
            where: { userId },
            select: {
                id: true,
                details: true,
                status: true,
                category: true,
                subcategory: true,
                sharedCount: true,
                viewedCount: true,
                clickedCount: true,
                likeCount: true,
                loveCount: true,
                commentsCount: true,
                savedCount: true,
                repostedCount: true,
                feedScore: true,
                createdAt: true,
                images: { take: 1, orderBy: { order: 'asc' }, select: { url: true } },
            },
        });

        const adIds = ads.map(a => a.id);

        // ── 2. Événements sur la période courante ─────────────────
        const [currentEvents, previousEvents] = await Promise.all([
            prisma.userEvent.groupBy({
                by: ['type'],
                where: { adId: { in: adIds }, createdAt: { gte: start, lte: end } },
                _count: { type: true },
            }),
            prisma.userEvent.groupBy({
                by: ['type'],
                where: { adId: { in: adIds }, createdAt: { gte: prevStart, lte: prevEnd } },
                _count: { type: true },
            }),
        ]);

        // Index par type
        const curr = Object.fromEntries(currentEvents.map(e => [e.type, e._count.type]));
        const prev = Object.fromEntries(previousEvents.map(e => [e.type, e._count.type]));

        // ── 3. Métriques audience ─────────────────────────────────
        const totalViews = curr.VIEW ?? 0
        const totalClicks = curr.CLICK ?? 0
        const totalMessages = curr.MESSAGE ?? 0
        const ctr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : 0
        const activeCount = ads.filter(a => a.status === 'ACTIVE').length
        const avgContactRate = totalViews > 0
            ? ((totalMessages / totalViews) * 100).toFixed(1)
            : 0;


        // ── 4. Métriques sociales ─────────────────────────────────
        const likes = curr.LIKE ?? 0
        const loves = curr.LOVE ?? 0
        const saves = curr.SAVE ?? 0
        const reposts = curr.REPOST ?? 0
        const comments = curr.COMMENT ??0
        const follows = curr.FOLLOW ?? 0


        // Followers total
        const totalFollowers = await prisma.adsStoreFollow.count({
            where: { userId },
        }).catch(() => 0)

        // Score de confiance (basé sur transactions escrow réussies + avis)
        const escrowSuccess = await prisma.adsEscrowTransaction.count({
            where: { sellerId: userId, status: 'RELEASED' },
        }).catch(() => 0)

        const trustScore = Math.min(100, Math.round(escrowSuccess * 8 + totalFollowers * 0.5));


        // ── 5. Métriques escrow ───────────────────────────────────
        const [escrowCurrent, escrowPrev, escrowPending, recentTxs, reviews] =
            await Promise.all([

                // Revenus libérés sur la période
                prisma.adsEscrowTransaction.aggregate({
                    where: { sellerId: userId, status: 'RELEASED', releasedAt: { gte: start } },
                    _sum: { sellerAmount: true },
                    _count: { id: true },
                }),

                // Revenus libérés période précédente (pour tendance)
                prisma.adsEscrowTransaction.aggregate({
                    where: {
                        sellerId: userId, status: 'RELEASED',
                        releasedAt: { gte: prevStart, lte: prevEnd }
                    },
                    _sum: { sellerAmount: true },
                }),

                // En cours (FUNDED ou PENDING)
                prisma.adsEscrowTransaction.aggregate({
                    where: { sellerId: userId, status: { in: ['FUNDED', 'PENDING'] } },
                    _sum: { sellerAmount: true },
                    _count: { id: true },
                }),

                // 5 transactions récentes
                prisma.adsEscrowTransaction.findMany({
                    where: { sellerId: userId },
                    orderBy: { createdAt: 'desc' },
                    take: 5,
                    include: { ad: { select: { details: true } } },
                }),

                // Avis post-transaction
                prisma.adsReview.aggregate({
                    where: { sellerId: userId },
                    _avg: { rating: true },
                    _count: { id: true },
                }).catch(() => ({ _avg: { rating: null }, _count: { id: 0 } })),
            ]);


        const totalReleased = escrowCurrent._sum.sellerAmount ?? 0
        const totalPending = escrowPending._sum.sellerAmount ?? 0
        const successCount = escrowCurrent._count.id
        const totalTxCount = await prisma.adsEscrowTransaction.count({
            where: { sellerId: userId }
        }).catch(() => 0);


        // ── 6. Données pour les graphiques ───────────────────────
        const chartData = await this._buildChartData({ adIds, start, end, period });

        // ── 7. Top 5 annonces ─────────────────────────────────────
        const topAds = ads
            .filter(a => a.status === 'ACTIVE')
            .map(a => ({
                id: a.id,
                title: a.details?.title,
                image: a.images[0]?.url ?? null,
                views: a.viewedCount,
                clicks: a.clickedCount,
                categoryId: a.category?.slug,
                subcategoryId: a.subcategory,
                reactions: (a.likeCount ?? 0) + (a.loveCount ?? 0),
                ctr: a.viewedCount > 0
                    ? ((a.clickedCount / a.viewedCount) * 100).toFixed(1)
                    : '0.0',
                trend: null,  // Enrichir avec les données de période si nécessaire
            }))
            .sort((a, b) => b.views - a.views)
            .slice(0, 5)

        // ── 8. Tendances ──────────────────────────────────────────
        const trends = {
            views: this._pctChange(totalViews, prev.VIEW ?? 0),
            clicks: this._pctChange(totalClicks, prev.CLICK ?? 0),
            ctr: null,
            messages: this._pctChange(totalMessages, prev.MESSAGE ?? 0),
            comments: this._pctChange(comments, prev.COMMENT ?? 0),
            saves: this._pctChange(saves, prev.SAVE ?? 0),
            reactions: this._pctChange(likes + loves, (prev.LIKE ?? 0) + (prev.LOVE ?? 0)),
            reposts: this._pctChange(reposts, prev.REPOST ?? 0),
            followers: this._pctChange(follows, prev.FOLLOW ?? 0),
            revenue: this._pctChange(totalReleased, escrowPrev._sum.sellerAmount ?? 0),
            transactions: this._pctChange(successCount, 0),
        }

        // ── 9. Réponse ────────────────────────────────────────────
        return {
            ads: {
                totalViews,
                totalClicks,
                totalMessages,
                activeCount,
                avgContactRate,
            },
            social: {
                totalReactions: likes + loves,
                likes,
                loves,
                comments,
                totalSaves: saves,
                totalReposts: reposts,
                newFollowers: follows,
                totalFollowers,
                trustScore,
            },
            escrow: {
                totalReleased,
                totalPending,
                successCount,
                totalCount: totalTxCount,
                avgRating: reviews._avg.rating
                    ? reviews._avg.rating.toFixed(1)
                    : null,
                reviewCount: reviews._count.id,
                recentTransactions: recentTxs.map(tx => ({
                    id: tx.id,
                    adTitle: tx.ad.details?.title,
                    amount: tx.amount,
                    commission: tx.commissionAmount,
                    sellerAmount: tx.sellerAmount,
                    status: tx.status,
                })),
            },
            ctr,
            trends,
            chartData,
            topAds,
        };
    };

    // ─── Données chronologiques pour les graphiques ──────────────
    async _buildChartData({ adIds, start, end, period }) {
        // Grouper les événements par jour
        const events = await prisma.userEvent.findMany({
            where: {
                adId: { in: adIds },
                createdAt: { gte: start, lte: end },
                type: { in: ['VIEW', 'CLICK', 'LIKE', 'LOVE', 'SAVE', 'REPOST', 'COMMENT', 'MESSAGE'] },
            },
            select: { type: true, createdAt: true },
        })

        // Construire un index par date (YYYY-MM-DD)
        const byDate = {}
        events.forEach(event => {
            const date = event.createdAt.toISOString().split('T')[0]
            if (!byDate[date]) {
                byDate[date] = { date, views: 0, clicks: 0, messages: 0, likes: 0, loves: 0, reposts: 0, comments: 0, saves: 0 }
            }
            const map = {
                VIEW: 'views', CLICK: 'clicks', MESSAGE: 'messages', SAVE: 'saves',
                LIKE: 'likes', LOVE: 'loves', REPOST: 'reposts', COMMENT: 'comments'
            }
            if (map[event.type]) byDate[date][map[event.type]]++
        })

        // Trier par date
        return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date))
    }

    async getAdStatsById(userId, adId, period) {
        const startDate = this._getStartDate(period);
        const endDate = new Date();

        // Vérifier que l'annonce appartient bien à l'utilisateur
        const ad = await prisma.ad.findFirst({
            where: { id: adId, userId },
            select: { id: true, details: true }
        });
        if (!ad) throw new Error('Annonce non trouvée');

        // Statistiques globales pour cette annonce
        const [totalViews, totalClicks] = await Promise.all([
            prisma.adView.count({
                where: {
                    adId,
                    createdAt: { gte: startDate, lte: endDate }
                }
            }),
            prisma.adClick.count({
                where: {
                    adId,
                    createdAt: { gte: startDate, lte: endDate }
                }
            })
        ]);

        const ctr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : 0;

        // Données par jour pour le graphique
        const days = [];
        const current = new Date(startDate);
        while (current <= endDate) {
            const dayStart = new Date(current);
            const dayEnd = new Date(current);
            dayEnd.setHours(23, 59, 59, 999);

            const [views, clicks] = await Promise.all([
                prisma.adView.count({
                    where: {
                        adId,
                        createdAt: { gte: dayStart, lte: dayEnd }
                    }
                }),
                prisma.adClick.count({
                    where: {
                        adId,
                        createdAt: { gte: dayStart, lte: dayEnd }
                    }
                })
            ]);

            days.push({
                date: this._formatDate(current),
                views,
                clicks
            });

            current.setDate(current.getDate() + 1);
        }

        return {
            adId,
            title: ad.details?.title || 'Sans titre',
            totalViews,
            totalClicks,
            ctr,
            chartData: days
        };
    }
}

module.exports = new StatsService();