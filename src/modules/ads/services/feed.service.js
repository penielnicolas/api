const { prisma } = require('../../../config/database');
const { getUserTopCategories } = require('../../account/services/user.service');
const { GEO_BOOST, FOLLOW_BOOST, CATEGORY_BOOST } = require('./feedScoreJob')

class FeedService {
    // ═════════════════════════════════════════════════════════════
    // GET FEED — Récupérer le feed personnalisé
    // ═════════════════════════════════════════════════════════════
    /**
     * @param {Object} params
     * @param {string}   params.userId       — utilisateur connecté (null = anonyme)
     * @param {string}   params.city         — ville de l'utilisateur (ex: 'Abidjan')
     * @param {string}   params.categorySlug — filtre catégorie (optionnel)
     * @param {number}   params.page
     * @param {number}   params.limit
     * @param {'feed'|'latest'|'nearby'} params.mode
     *
     * @returns {{ ads, pagination, meta }}
     */

    async getFeed({
        userId = null,
        city = null,
        categorySlug = null,
        page = 1,
        limit = 20,
        mode = 'feed',
    }) {
        const offset = (page - 1) * limit;

        // ── 1. Charger les données contextuelles de l'utilisateur ──
        const [topCategories, followedSellerIds] = await Promise.all([
            userId ? getUserTopCategories(userId, 5) : Promise.resolve([]),
            userId ? this.getFollowedSellerIds(userId) : Promise.resolve([]),
        ]);

        // ── 2. Construction de la requête de base ──────────────────
        const where = {
            status: 'ACTIVE',
            ...(categorySlug ? {
                OR: [
                    { category: { slug: categorySlug } },
                    { subCategory: { slug: categorySlug } },
                ]
            } : {}),
        };

        // ── 3. Récupérer les annonces avec leur feedScore ──────────
        const ads = await prisma.ad.findMany({
            where,
            take: limit * 3,  // On prend plus pour re-trier avec les boosts
            skip: mode === 'latest' ? offset : 0,  // Pagination directe seulement en mode latest
            include: {
                category: { select: { id: true, name: true, slug: true } },
                subCategory: { select: { id: true, name: true, slug: true } },
                seller: {
                    select: {
                        id: true,
                        name: true,
                        city: true,
                        isVerified: true,
                        // Score de réputation pré-calculé
                        trustScore: true,
                    }
                },
                images: { orderBy: { order: 'asc' } },
                _count: { select: { reactions: true, comments: true, shares: true, clicks: true, } },
            },
            orderBy: mode === 'latest'
                ? { createdAt: 'desc' }
                : { feedScore: 'desc' },
        });

        // ── 4. Appliquer les boosts contextuels (Phase 0) ──────────
        // Re-tri en mémoire avec les multiplicateurs personnalisés.
        // Léger car on travaille sur max limit*3 éléments.
        const scoredAds = mode === 'latest'
            ? ads
            : ads
                .map(ad => ({
                    ...ad,
                    _personalizedScore: this.computePersonalizedScore(ad, {
                        city,
                        topCategories,
                        followedSellerIds,
                    }),
                }))
                .sort((a, b) => b._personalizedScore - a._personalizedScore)
                .slice(offset, offset + limit)

        // ── 5. Compter le total pour la pagination ─────────────────
        const total = await prisma.ad.count({ where })

        // ── 6. Nettoyer la réponse (supprimer les champs internes) ──
        const cleanAds = scoredAds.map(({ _personalizedScore, ...ad }) => ad)

        return {
            ads: cleanAds,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
                hasMore: page * limit < total,
            },
            meta: {
                mode,
                personalized: !!userId,
                topCategories,    // Pour debug / analytics
            },
        }
    }
    // ─── Score personnalisé au runtime ───────────────────────────
    /**
     * Applique les boosts contextuels au feedScore pré-calculé.
     * Exécuté en mémoire après la requête BDD — rapide.
     */
    async computePersonalizedScore(ad, { city, topCategories, followedSellerIds }) {
        let score = ad.feedScore ?? 0

        // Boost géographique — même ville que l'utilisateur
        if (city && ad.seller?.city?.toLowerCase() === city.toLowerCase()) {
            score *= GEO_BOOST
        }

        // Boost vendeur suivi
        if (followedSellerIds.includes(ad.sellerId)) {
            score *= FOLLOW_BOOST
        }

        // Boost catégorie favorite
        const adCategorySlug = ad.category?.slug ?? ad.subCategory?.slug
        if (adCategorySlug && topCategories.includes(adCategorySlug)) {
            const rank = topCategories.indexOf(adCategorySlug)
            // Boost décroissant selon le rang : catégorie #1 = ×1.3, #5 = ×1.06
            score *= 1 + (CATEGORY_BOOST - 1) * (1 - rank / topCategories.length)
        }

        return score
    };

    // ─── IDs des vendeurs suivis par l'utilisateur ───────────────
    async getFollowedSellerIds(userId) {
        // Adapte selon ton modèle Follow existant
        const follows = await prisma.follow.findMany({
            where: { followerId: userId },
            select: { followingId: true },
        }).catch(() => [])

        return follows.map(f => f.followingId)
    }

    // ═════════════════════════════════════════════════════════════
    // GET FEED SECTION — Feed segmenté (pour la home page)
    // ═════════════════════════════════════════════════════════════
    /**
     * Retourne plusieurs sections pour la home page :
     *   - "Pour toi"    : feed personnalisé
     *   - "Près de toi" : annonces dans ta ville
     *   - "Tendances"   : les plus actives des dernières 48h
     *   - "Suivis"      : uniquement les vendeurs suivis
     */
    async getFeedSections({ userId, city, limit = 8 }) {
        const [personalized, nearby, trending, following] = await Promise.all([

            // Pour toi
            getFeed({ userId, city, limit, mode: 'feed' }),

            // Près de toi
            city ? prisma.ad.findMany({
                where: { status: 'ACTIVE', seller: { city } },
                take: limit,
                orderBy: { feedScore: 'desc' },
                include: { images: { take: 1 }, seller: { select: { id: true, name: true, isVerified: true } } },
            }) : Promise.resolve([]),

            // Tendances — publiées dans les 48h et score élevé
            prisma.ad.findMany({
                where: {
                    status: 'ACTIVE',
                    createdAt: { gte: new Date(Date.now() - 48 * 3_600_000) },
                },
                take: limit,
                orderBy: { feedScore: 'desc' },
                include: { images: { take: 1 }, seller: { select: { id: true, name: true, isVerified: true } } },
            }),

            // Suivis
            userId ? getFeed({ userId, city, limit, mode: 'feed' })
                .then(r => ({
                    ...r,
                    ads: r.ads.filter(ad => r.meta.topCategories.length > 0),
                }))
                : Promise.resolve({ ads: [] }),
        ])

        return {
            forYou: personalized.ads,
            nearby: Array.isArray(nearby) ? nearby : [],
            trending,
            following: following.ads,
        }
    }
};


module.exports = new FeedService();