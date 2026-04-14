const { prisma } = require("../../../config/database");

class SearchService {
    // ═══════════════════════════════════════════════════════
    // SUGGESTIONS — Autocomplétion en temps réel
    // ═══════════════════════════════════════════════════════
    async getSuggestions(q) {
        const keyword = q.trim().toLowerCase()
        if (keyword.length < 2) return []

        // Exécuter les 4 sources en parallèle
        const [ads, categories, sellers, trending] = await Promise.allSettled([
            this._searchAds(keyword),
            this._searchCategories(keyword),
            this._searchSellers(keyword),
            this._getTrending(keyword),
        ])

        const safeResult = r => r.status === 'fulfilled' ? r.value : []

        // Ordre d'affichage : tendances → catégories → annonces → vendeurs
        return [
            ...safeResult(trending),
            ...safeResult(categories),
            ...safeResult(ads),
            ...safeResult(sellers),
        ]
    };

    // ─── Annonces via Full-Text Search ───────────────────────
    // P2 : prisma.$queryRaw utilise l'index GIN → O(log n)
    // P1 : status = 'ACTIVE'
    _searchAds = async (keyword) => {
        try {
            // plainto_tsquery gère les mots multiples et les variantes
            const ads = await prisma.$queryRaw`
                SELECT
                    a.id,
                    a.details,
                    a.status,
                    ts_rank(
                        to_tsvector('french', COALESCE(a.search_text, '')),
                        plainto_tsquery('french', ${keyword})
                    ) AS rank,
                    json_agg(
                        json_build_object('url', i.url)
                        ORDER BY i."order" ASC
                    ) FILTER (WHERE i.url IS NOT NULL) AS images,
                    json_build_object(
                        'id',   c.id,
                        'name', c.name,
                        'slug', c.slug
                    ) AS category
                FROM ads a
                LEFT JOIN ad_images i ON i.ad_id = a.id
                LEFT JOIN ad_categories c ON c.id = a.category_id
                WHERE
                    a.status = 'ACTIVE'
                    AND a.isActive = true
                    AND (
                        to_tsvector('french', COALESCE(a.search_text, ''))
                            @@ plainto_tsquery('french', ${keyword})
                        OR a.search_text ILIKE ${'%' + keyword + '%'}
                    )
                GROUP BY a.id, c.id, c.name, c.slug
                ORDER BY rank DESC
                LIMIT 5
            `

            return ads.map(ad => ({
                type: 'AD',
                id: ad.id,
                name: ad.details?.title ?? '',
                value: ad.details?.title ?? '',
                category: ad.category,
                image: ad.images?.[0]?.url ?? null,
            }))

        } catch (err) {
            // Fallback Prisma si FTS échoue (ex: index pas encore créé)
            console.warn('[search] FTS failed, falling back to ILIKE:', err.message)
            return this._searchAdsFallback(keyword)
        }
    }

    // Fallback ILIKE si l'index GIN n'est pas encore en place
    _searchAdsFallback = async (keyword) => {
        const ads = await prisma.ad.findMany({
            where: {
                isActive: true,
                status: 'ACTIVE',           // P1 corrigé
                OR: [
                    { searchText: { contains: keyword, mode: 'insensitive' } }, // P5
                    { details: { path: ['title'], string_contains: keyword } },
                ],
            },
            select: {
                id: true,
                details: true,
                category: { select: { id: true, name: true, slug: true } },
                images: { select: { url: true }, take: 1, orderBy: { order: 'asc' } },
            },
            take: 5,
        })

        return ads.map(ad => ({
            type: 'AD',
            id: ad.id,
            name: ad.details?.title ?? '',
            value: ad.details?.title ?? '',
            category: ad.category,
            image: ad.images?.[0]?.url ?? null,
        }))
    }

    // ─── Catégories ───────────────────────────────────────────
    _searchCategories = async (keyword) => {
        const categories = await prisma.adCategory.findMany({
            where: {
                isActive: true,
                OR: [
                    { name: { contains: keyword, mode: 'insensitive' } },
                    { slug: { contains: keyword, mode: 'insensitive' } },
                ],
            },
            select: {
                id: true,
                name: true,
                slug: true,
                image: true,
                level: true,
                parent: { select: { name: true, slug: true } },
            },
            take: 3,
        })

        return categories.map(cat => ({
            type: 'CATEGORY',
            id: cat.id,
            name: cat.name,
            value: cat.slug,
            image: cat.image ?? null,
            // Affiche "Électronique → Téléphones" si sous-catégorie
            displayCategory: cat.level === 2 ? cat.parent?.name : null,
        }))
    }

    // ─── P3 : Vendeurs ────────────────────────────────────────
    _searchSellers = async (keyword) => {
        const sellers = await prisma.user.findMany({
            where: {
                isActive: true,
                OR: [
                    { firstName: { contains: keyword, mode: 'insensitive' } },
                    { lastName: { contains: keyword, mode: 'insensitive' } },
                    { store: { name: { contains: keyword, mode: 'insensitive' } } },
                ],
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
                isVerified: true,
                store: { select: { name: true, slug: true, logo: true } },
                _count: { select: { ads: true } },
            },
            take: 2,
        })

        return sellers.map(user => ({
            type: 'SELLER',
            id: user.id,
            name: user.store?.name ?? `${user.firstName} ${user.lastName}`.trim(),
            value: user.store?.slug ?? user.id,
            image: user.store?.logo ?? user.avatar ?? null,
            isVerified: user.isVerified,
            adCount: user._count.ads,
            // Pour la navigation : /stores/slug ou /profiles/id
            url: user.store
                ? `/stores/${user.store.slug}`
                : `/profiles/${user.id}`,
        }))
    }

    // ─── P4 : Recherches tendances ────────────────────────────
    // Termes populaires qui commencent par keyword
    _getTrending = async (keyword) => {
        const trending = await prisma.popularSearch.findMany({
            where: {
                query: { startsWith: keyword, mode: 'insensitive' },
                count: { gt: 5 },  // seuil minimum de popularité
            },
            orderBy: { count: 'desc' },
            take: 2,
            select: { query: true, count: true },
        })

        return trending.map(t => ({
            type: 'TRENDING',
            id: `trending-${t.query}`,
            name: t.query,
            value: t.query,
            image: null,
            count: t.count,
        }))
    };

    // ═══════════════════════════════════════════════════════
    // SEARCH — Résultats complets (page /ads/search)
    // ═══════════════════════════════════════════════════════
    async search({ q, category, city, minPrice, maxPrice, page = 1, limit = 20 }) {
        const keyword = q?.trim();
        if (!keyword) return { ads: [], total: 0, page, totalPages: 0 };

        const offset = (page - 1) * limit;

        // Construction dynamique des conditions WHERE
        const conditions = [];
        const params = [];

        // Condition sur le texte (recherche)
        conditions.push(`(
            to_tsvector('french', COALESCE(a."search_text", '')) @@ plainto_tsquery('french', $${params.length + 1})
            OR a.search_text ILIKE '%' || $${params.length + 1} || '%'
        )`);
        params.push(keyword);

        // Filtre ville
        if (city) {
            conditions.push(`a.location->>'city' ILIKE '%' || $${params.length + 1} || '%'`);
            params.push(city);
        }

        // Filtre catégorie
        if (category) {
            conditions.push(`c.slug = $${params.length + 1}`);
            params.push(category);
        }

        // Filtre prix min
        if (minPrice !== null && minPrice !== undefined) {
            conditions.push(`(a.details->>'price')::int >= $${params.length + 1}`);
            params.push(minPrice);
        }

        // Filtre prix max
        if (maxPrice !== null && maxPrice !== undefined) {
            conditions.push(`(a.details->>'price')::int <= $${params.length + 1}`);
            params.push(maxPrice);
        }

        const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        // Requête principale
        const adsQuery = `
        SELECT
            a.id,
            a.details,
            a.location,
            a.status,
            a.feed_score,
            a.published_at AS "publishedAt",
            a.created_at AS "createdAt",
            a.updated_at AS "updatedAt",
            ts_rank(
                to_tsvector('french', COALESCE(a.search_text, '')),
                plainto_tsquery('french', $1)
            ) AS text_rank,
            ts_rank(
                to_tsvector('french', COALESCE(a.search_text, '')),
                plainto_tsquery('french', $1)
            ) * (1 + a.feed_score * 0.1) AS final_score,
            json_build_object(
                'id', c.id, 'name', c.name, 'slug', c.slug
            ) AS category,
            json_agg(
                json_build_object('url', i.url)
                ORDER BY i."order"
            ) FILTER (WHERE i.url IS NOT NULL) AS images,
            json_build_object(
                'id', u.id,
                'firstName', u.first_name,
                'lastName', u.last_name,
                'isVerified', u.is_verified
            ) AS user
        FROM ads a
        LEFT JOIN ad_categories c  ON c.id  = a.category_id
        LEFT JOIN ad_images     i  ON i.ad_id = a.id
        LEFT JOIN users         u  ON u.id  = a.user_id
        ${whereClause}
        GROUP BY a.id, c.id, c.name, c.slug, u.id
        ORDER BY final_score DESC
        LIMIT ${limit} OFFSET ${offset}
    `;

        // Requête de comptage
        const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM ads a
        LEFT JOIN ad_categories c ON c.id = a.category_id
        ${whereClause}
    `;

        try {
            const [adsResult, countResult] = await Promise.all([
                prisma.$queryRawUnsafe(adsQuery, ...params),
                prisma.$queryRawUnsafe(countQuery, ...params)
            ]);

            const total = countResult[0]?.total ?? 0;
            const totalPages = Math.ceil(total / limit);

            return { ads: adsResult, total, page, totalPages };
        } catch (err) {
            console.error('[search] Full search error:', err);
            return { ads: [], total: 0, page, totalPages: 0 };
        }
    }

    async searchPeople({ q, page = 1, limit = 20 }) {
        const keyword = q?.trim();
        if (!keyword) {
            return { people: [], total: 0, page, totalPages: 0 };
        }

        const offset = (page - 1) * limit;

        const keywords = keyword.split(/\s+/).filter(Boolean);

        const where = {
            isActive: true,
            AND: keywords.map(k => ({
                OR: [
                    { firstName: { contains: k, mode: 'insensitive' } },
                    { lastName: { contains: k, mode: 'insensitive' } },
                ],
            })),
        };

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                    address: {
                        select: {
                            type: true,
                            city: true,
                        }
                    },
                    isVerified: true,
                    _count: { select: { ads: true } },
                },
                skip: offset,
                take: limit,
                orderBy: [
                    { isVerified: 'desc' },
                    { createdAt: 'desc' },
                ],
            }),
            prisma.user.count({ where }),
        ]);

        const people = users.map(u => {
            const homeAddress = u.address?.find(addr => addr.type?.includes('HOME'));

            return {
                id: u.id,
                displayName: `${u.firstName} ${u.lastName}`.trim(),
                commune: homeAddress?.city ?? null,
                avatar: u.avatar ?? null,
                isVerified: u.isVerified,
                adsCount: u._count.ads,
                subtitle: u._count.ads > 0
                    ? `${u._count.ads} annonce${u._count.ads > 1 ? 's' : ''}`
                    : 'Nouveau vendeur',
                url: `/profiles/${u.id}`,
                roles: u._count.ads > 0 ? ['seller'] : [],
            };
        });

        return {
            people,
            total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    // ═══════════════════════════════════════════════════════
    // STORIES — Stories actives dont le caption/auteur match
    // ═══════════════════════════════════════════════════════
    async searchStories({ q, page = 1, limit = 20, userId }) {
        const keyword = q?.trim();
        if (!keyword) return { stories: [], total: 0, page, totalPages: 0 };

        const now = new Date();
        const offset = (page - 1) * limit;

        const where = {
            expiresAt: { gt: now },
            OR: [
                { caption: { contains: keyword, mode: 'insensitive' } },
                {
                    author: {
                        OR: [
                            { firstName: { contains: keyword, mode: 'insensitive' } },
                            { lastName: { contains: keyword, mode: 'insensitive' } },
                        ],
                    }
                },
                { ad: { details: { path: ['title'], string_contains: keyword } } },
            ],
        };

        const [stories, total] = await Promise.all([
            prisma.adStory.findMany({
                where,
                include: {
                    author: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true,
                            isVerified: true,
                            store: { select: { id: true, name: true, logo: true } },
                        },
                    },
                    pollOptions: {
                        include: {
                            _count: { select: { votes: true } },
                            votes: userId ? {
                                where: { voterId: userId },
                                select: { id: true, voterId: true },
                            } : false,
                        },
                    },
                    ad: {
                        select: {
                            id: true,
                            details: true,
                            images: { take: 1, select: { url: true } },
                        }
                    },
                    reactions: userId ? {
                        where: { userId: userId },
                        select: { id: true, emoji: true, userId: true },
                    } : {
                        select: { id: true, emoji: true, userId: true },
                    },
                    views: userId ? {
                        where: { viewerId: userId },
                        select: { id: true, viewerId: true },
                    } : false,
                    _count: { select: { views: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip: offset,
                take: limit,
            }),
            prisma.adStory.count({ where }),
        ]);

        // Transformer les stories pour le frontend
        const formattedStories = stories.map(story => ({
            id: story.id,
            type: story.type,
            mediaUrl: story.mediaUrl,
            duration: story.duration,
            caption: story.caption,
            createdAt: story.createdAt,
            expiresAt: story.expiresAt,

            author: {
                id: story.author.id,
                firstName: story.author.firstName,
                lastName: story.author.lastName,
                avatar: story.author.avatar,
                isVerified: story.author.isVerified,
                store: story.author.store,
            },

            ad: story.ad ? {
                id: story.ad.id,
                title: story.ad.details?.title,
                price: story.ad.details?.price,
                images: story.ad.images,
            } : null,

            hasViewed: userId ? story.views?.length > 0 : false,
            viewCount: story._count.views,

            // Agrégation des réactions (tous les utilisateurs)
            reactions: story.reactions.reduce((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
            }, {}),

            // Réaction de l'utilisateur courant
            userReaction: userId
                ? story.reactions.find(r => r.userId === userId)?.emoji || null
                : null,

            pollOptions: story.pollOptions.map(opt => ({
                id: opt.id,
                text: opt.label, // ⚠️ Conversion label -> text pour le frontend
                voteCount: opt._count.votes,
                hasVoted: userId ? opt.votes?.length > 0 : false,
            })),

            // Pour les votes de l'utilisateur
            pollVotes: story.pollOptions.flatMap(opt =>
                opt.votes?.map(vote => ({
                    optionId: opt.id,
                    userId: vote.voterId,
                })) || []
            ),
        }));

        return {
            stories: formattedStories,
            total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    // ═══════════════════════════════════════════════════════
    // LOG SEARCH — Persister la recherche pour les tendances
    // ═══════════════════════════════════════════════════════
    async logSearch({ query, userId, category, city, resultCount, clickedAdId }) {
        if (!query?.trim()) return

        await Promise.allSettled([
            // Historique utilisateur
            prisma.adsSearchHistory.create({
                data: {
                    userId: userId ?? null,
                    query: query.trim(),
                    category: category ?? null,
                    city: city ?? null,
                    results: resultCount ?? 0,
                    clickedAdId: clickedAdId ?? null,
                },
            }),

            // Incrémenter les tendances
            prisma.adsPopularSearch.upsert({
                where: { query: query.trim().toLowerCase() },
                update: { count: { increment: 1 } },
                create: { query: query.trim().toLowerCase(), count: 1 },
            }),
        ])
    }
};

module.exports = new SearchService();