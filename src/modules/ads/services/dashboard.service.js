const { prisma } = require("../../../config/database");

class DashboardService {
    async overview(userId) {
        // ── Plage de dates — 7 derniers jours ──────────────────────
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)

        // ── Toutes les requêtes en parallèle ───────────────────────
        const [
            adsSummary,
            recentAds,
            events,
            escrowStats,
            subscription,
            store,
        ] = await Promise.all([
            // 1. Compteurs d'annonces par statut
            prisma.ad.groupBy({
                by: ['status'],
                where: { userId },
                _count: { status: true },
            }),

            // 2. 5 dernières annonces avec image
            prisma.ad.findMany({
                where: { userId },
                take: 5,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    details: true,
                    status: true,
                    createdAt: true,
                    feedScore: true,
                    viewedCount: true,
                    repostedCount: true,
                    sharedCount: true,
                    commentsCount: true,
                    clickedCount: true,
                    savedCount: true,
                    likeCount: true,
                    loveCount: true,
                    images: { take: 1, orderBy: { order: 'asc' }, select: { url: true } },
                    category: { select: { name: true, slug: true } },
                },
            }),

            // 3. Événements de la semaine pour les métriques
            prisma.userEvent.groupBy({
                by: ['type'],
                where: {
                    ad: { userId },        // événements sur les annonces du vendeur
                    createdAt: { gte: weekAgo },
                },
                _count: { type: true },
            }),

            // 4. Escrow — transactions actives + revenus de la semaine
            Promise.all([
                prisma.adsEscrowTransaction.aggregate({
                    where: { sellerId: userId, status: { in: ['PENDING', 'FUNDED'] } },
                    _sum: { sellerAmount: true },
                    _count: { id: true },
                }),
                prisma.adsEscrowTransaction.aggregate({
                    where: { sellerId: userId, status: 'RELEASED', releasedAt: { gte: weekAgo } },
                    _sum: { sellerAmount: true },
                    _count: { id: true },
                }),
            ]),

            // 5. Abonnement actif
            prisma.adsSubscription.findFirst({
                where: { userId, status: 'ACTIVE', endDate: { gte: new Date() } },
                include: { plan: { select: { name: true, slug: true } } },
                orderBy: { endDate: 'desc' },
            }).catch(() => null),

            // 6. Boutique
            prisma.adsStore.findFirst({
                where: { userId },
                select: {
                    id: true,
                    name: true,
                    slug: true,
                    logo: true,
                    _count: { select: { categories: true, ads: true } },
                },
            }).catch(() => null),
        ]);

        // ── Construire les métriques depuis UserEvent ───────────────
        const eventMap = Object.fromEntries(
            events.map(e => [e.type, e._count.type])
        );

        const totalViews = eventMap.VIEW ?? 0;
        const totalClicks = eventMap.CLICK ?? 0;
        const totalLikes = eventMap.LIKE ?? 0;
        const totalLoves = eventMap.LOVE ?? 0;
        const totalSaves = eventMap.SAVE ?? 0;
        const totalMessages = eventMap.MESSAGE ?? 0;

        const ctr = totalViews > 0
            ? ((totalClicks / totalViews) * 100).toFixed(1)
            : '0.0';

        // ── Compteurs d'annonces par statut ────────────────────────
        const statusMap = Object.fromEntries(
            adsSummary.map(s => [s.status, s._count.status])
        );

        // ── Escrow ─────────────────────────────────────────────────
        const [escrowPending, escrowReleased] = escrowStats;

        // ── Réponse finale ─────────────────────────────────────────
        return {
            success: true,
            data: {

                // Métriques de la semaine
                stats: {
                    totalViews,
                    totalClicks,
                    totalLikes,
                    totalLoves,
                    totalSaves,
                    totalMessages,
                    ctr,
                },

                // Annonces
                adsSummary: {
                    // Compteurs par statut — adapter les clés à tes valeurs d'enum réelles
                    active: statusMap.ACTIVE ?? 0,
                    pending: statusMap.PENDING ?? 0,
                    expired: statusMap.EXPIRED ?? 0,
                    rejected: statusMap.REJECTED ?? 0,
                    total: adsSummary.reduce((acc, s) => acc + s._count.status, 0),
                },
                recentAds,

                // Escrow
                escrow: {
                    pendingAmount: escrowPending._sum.sellerAmount ?? 0,
                    pendingCount: escrowPending._count.id,
                    releasedAmount: escrowReleased._sum.sellerAmount ?? 0,
                    releasedCount: escrowReleased._count.id,
                },

                // Abonnement
                subscription: subscription
                    ? {
                        planName: subscription.plan.name,
                        planSlug: subscription.plan.slug,
                        endDate: subscription.endDate,
                        adsUsed: subscription.adsUsed ?? 0,
                        adsLimit: subscription.adsLimit ?? null,
                    }
                    : null,

                // Boutique
                store: store
                    ? {
                        id: store.id,
                        name: store.name,
                        slug: store.slug,
                        logo: store.logo,
                        categoryCount: store._count.categories,
                        adCount: store._count.ads,
                    }
                    : null,
            }
        };
    };
};

module.exports = new DashboardService();