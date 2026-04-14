const { prisma } = require("../../../config/database");

// ─── Poids des événements → feedScore de l'annonce ───────────
const EVENT_WEIGHTS = {
    VIEW: 0.1,
    CLICK: 0.5,
    LIKE: 2.0,
    LOVE: 2.5,
    COMMENT: 3.0,
    REPOST: 5.0,
    SAVE: 2.0,
    SHARE: 3.0,
    MESSAGE: 4.0,
    PURCHASE: 10.0,
}

class FeedEventService {
    // ═══════════════════════════════════════════════════════════
    // LOG EVENT — Point d'entrée unique
    // ═══════════════════════════════════════════════════════════
    /**
     * Toujours appelé via setImmediate() dans les controllers
     * pour ne jamais bloquer la réponse HTTP.
     *
     * @param {Object} params
     * @param {string} params.userId
     * @param {string} params.type          — EventType enum
     * @param {string} [params.adId]        — null si pas lié à une annonce
     * @param {string} [params.sellerId]    — null sauf FOLLOW/PROFILE_VIEW
     * @param {string} [params.categorySlug]
     * @param {number} [params.duration]    — secondes (VIEW/CLICK)
     * @param {string} [params.source]      — 'feed'|'search'|'profile'|'notification'
     */
    logEvent = async ({
        userId,
        type,
        adId = null,
        sellerId = null,
        categorySlug = null,
        duration = null,
        source = 'feed',
    }) => {
        if (!userId || !type) return;

        try {
            await Promise.all([

                // 1. Persister l'événement brut
                prisma.userEvent.create({
                    data: { userId, type, adId, sellerId, categorySlug, duration, source },
                }),

                // 2. Mettre à jour le profil d'intérêts
                categorySlug
                    ? this._updateInterests({ userId, categorySlug, type })
                    : Promise.resolve(),

                // 3. Incrémenter les compteurs dénormalisés sur l'annonce
                adId
                    ? this._updateAdCounters({ adId, type })
                    : Promise.resolve(),

            ])
        } catch (err) {
            // Silencieux — ne jamais faire crasher le controller appelant
            console.error('[feedEventService] logEvent error:', err.message)
        }
    };

    // ═══════════════════════════════════════════════════════════
    // GET USER TOP CATEGORIES
    // ═══════════════════════════════════════════════════════════
    getUserTopCategories = async (userId, limit = 5) => {
        const interests = await prisma.userInterest.findMany({
            where: { userId, score: { gt: 0 } },
            orderBy: { score: 'desc' },
            take: limit,
            select: { categorySlug: true, score: true },
        })
        return interests.map(i => i.categorySlug)
    };

    // ═══════════════════════════════════════════════════════════
    // MÉTHODES PRIVÉES
    // ═══════════════════════════════════════════════════════════

    _updateInterests = async ({ userId, categorySlug, type }) => {
        const weight = EVENT_WEIGHTS[type]
        if (!weight) return

        await prisma.userInterest.upsert({
            where: { userId_categorySlug: { userId, categorySlug } },
            update: {
                score: { increment: weight },
                eventCount: { increment: 1 },
            },
            create: {
                userId,
                categorySlug,
                score: Math.max(0, weight),
                eventCount: 1,
            },
        })
    }

    _updateAdCounters = async ({ adId, type }) => {
        const counterField = {
            VIEW: 'viewedCount',
            CLICK: 'clickedCount',
            SAVE: 'savedCount',
            SHARE: 'sharedCount',
            MESSAGE: 'commentCount',
            REPOST: 'repostedCount',
        }[type]

        if (!counterField) return  // LIKE/LOVE → gérés par reactionService

        await prisma.ad.update({
            where: { id: adId },
            data: { [counterField]: { increment: 1 } },
        }).catch(() => { })  // Silencieux si annonce supprimée
    }
};

module.exports = new FeedEventService();