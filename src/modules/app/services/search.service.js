const { prisma } = require("../../../config/database");

class SearchEngineService {
    async searchAds(query, limit = 10) {
        if (!query || query.trim().length === 0) {
            return [];
        }

        try {
            const ads = await prisma.ad.findMany({
                where: {
                    isActive: true,
                    status:'ACTIVE',
                    searchText: {
                        contains: query,
                        mode: "insensitive",
                    },
                    OR: [
                        {
                            searchText: {
                                contains: query,
                                mode: "insensitive",
                            }
                        },
                        {
                            user: {
                                OR: [
                                    {
                                        firstName: {
                                            contains: query,
                                            mode: "insensitive",
                                        }
                                    },
                                    {
                                        lastName: {
                                            contains: query,
                                            mode: "insensitive",
                                        }
                                    },
                                ]
                            }
                        }
                    ]
                },
                take: limit,
                select: {
                    id: true,
                    details: true,
                    images: true,
                    location: true,
                    category: {
                        select: {
                            name: true,
                            slug: true,
                        }
                    },
                    subcategory: true,
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true
                        }
                    },
                    createdAt: true
                },
                orderBy: {
                    createdAt: 'desc'
                }
            });

            // Formater les résultats pour le frontend
            return ads.map(ad => {
                // Créer un titre à partir des détails
                const title = ad.details && ad.details.length > 50
                    ? ad.details?.titre_annonce.substring(0, 50) + '...'
                    : ad.details?.titre_annonce || 'Annonce sans titre';

                const url = `category/${ad.category.slug}/${ad.subcategory}/${ad.id}`;
                return {
                    id: ad.id,
                    title: title,
                    description: ad.details?.description.substring(0, 200) + '...',
                    image: ad.images?.[0] || null,
                    location: ad.location,
                    price: ad.details?.price,
                    category: ad.categoryId,
                    subcategory: ad.subcategory,
                    user: ad.user,
                    url: url,
                    type: 'ad',
                    source: 'ads',
                    createdAt: ad.createdAt
                };
            });

        } catch (error) {
            console.error('❌ Erreur searchAds:', error);
            return [];
        }
    }

    async searchUsers(query, limit = 5) {
        if (!query || query.trim().length === 0) {
            return [];
        }

        try {
            // Séparer les termes de recherche
            const searchTerms = query.trim().split(/\s+/);
            console.log('🔍 Termes de recherche:', searchTerms);

            // Construire les conditions OR pour chaque terme
            const orConditions = searchTerms.flatMap(term => [
                {
                    firstName: {
                        contains: term,
                        mode: "insensitive",
                    }
                },
                {
                    lastName: {
                        contains: term,
                        mode: "insensitive",
                    }
                },
            ]);

            const users = await prisma.user.findMany({
                where: {
                    status: 'DRAFT',
                    isActive: true,
                    role: 'USER',
                    OR: orConditions
                },
                take: limit,
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                    createdAt: true
                },
                orderBy: {
                    createdAt: 'desc'
                }
            });

            // Formater les résultats pour le frontend
            return users.map(user => {
                const fullName = `${user.firstName} ${user.lastName}`.trim();
                return {
                    id: user.id,
                    title: fullName || 'Utilisateur',
                    description: 'Membre',
                    image: user.avatar,
                    type: 'user',
                    source: 'users',
                    createdAt: user.createdAt
                };
            });

        } catch (error) {
            console.error('❌ Erreur searchUsers:', error);
            return [];
        }
    }

    async searchAllPreview(query, limitPerCategory = 3) {
        if (!query || query.trim().length === 0) {
            return {
                ads: { type: 'ads', results: [], count: 0 },
                users: { type: 'users', results: [], count: 0 }
            };
        }

        try {
            const [ads, users] = await Promise.all([
                this.searchAds(query, limitPerCategory),
                this.searchUsers(query, limitPerCategory)
            ]);

            console.log(`📊 Résultats trouvés - Ads: ${ads.length}, Users: ${users.length}`);

            return {
                ads: {
                    type: 'ads',
                    results: ads,
                    count: ads.length
                },
                users: {
                    type: 'users',
                    results: users,
                    count: users.length
                }
            };

        } catch (error) {
            console.error('❌ Erreur searchAllPreview:', error);
            return {
                ads: { type: 'ads', results: [], count: 0 },
                users: { type: 'users', results: [], count: 0 }
            };
        }
    }

    async getAdvancedSearch(filters) {
        console.log('🔍 Filtres de recherche:', filters);

        const {
            q = '',
            category = '',
            location = '',
            sortBy = 'relevance',
            page = 1,
            limit = 20
        } = filters;

        const take = parseInt(limit);
        const skip = (parseInt(page) - 1) * take;

        // 1. CONSTRUIRE LA CLAUSE WHERE
        const where = {
            isActive: true,
            status: 'ACTIVE',
            AND: [] // Filtres supplémentaires
        };

        // A. FILTRE PAR TEXTE (q)
        if (q && q.trim()) {
            const cleanQuery = q.trim();
            // const terms = cleanQuery.toLowerCase().split(/\s+/).filter(t => t.length > 1);

            const textConditions = [];

            // Recherche dans searchText (champ concaténé)
            textConditions.push({
                searchText: {
                    contains: cleanQuery,
                    mode: 'insensitive'
                }
            });

            // Recherche par termes individuels pour plus de précision
            // if (terms.length > 0) {
            //     terms.forEach(term => {
            //         textConditions.push({
            //             OR: [
            //                 { searchText: { contains: term, mode: 'insensitive' } },
            //                 { details: { path: ['title'], contains: term, mode: 'insensitive' } },
            //                 { details: { path: ['description'], contains: term, mode: 'insensitive' } },
            //             ]
            //         });
            //     });
            // }

            where.AND.push({ OR: textConditions });
        }

        // B. FILTRE PAR CATÉGORIE (category)
        if (category && category.trim()) {
            where.AND.push({
                category: {
                    OR: [
                        { name: { equals: category.trim(), mode: 'insensitive' } },
                        { slug: { equals: category.trim() } }
                    ]
                }
            });
        }

        // C. FILTRE PAR LOCALISATION (location)
        if (location && location.trim()) {
            where.AND.push({
                OR: [
                    { location: { path: ['city'], contains: location.trim(), mode: 'insensitive' } }
                ]
            })
        }

        console.log('📋 WHERE clause construite:', JSON.stringify(where, null, 2));

        // 2. DÉTERMINER L'ORDRE DE TRI
        let orderBy = {};
        switch (sortBy) {
            case 'date_desc':
                orderBy = { createdAt: 'desc' };
                break;
            case 'date_asc':
                orderBy = { createdAt: 'asc' };
                break;
            case 'relevance':
            default:
                // Par défaut: boostées, puis score, puis date
                orderBy = { createdAt: 'desc' };
                break;
        }

        // 3. EXÉCUTER LES REQUÊTES
        const [data, total] = await Promise.all([
            prisma.ad.findMany({
                where,
                skip,
                take,
                orderBy,
                include: {
                    images: {
                        where: { isPrimary: true },
                        take: 1,
                        select: {
                            id: true,
                            url: true,
                        }
                    },
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        }
                    },
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            isActive: true,
                            avatar: true,
                            // rateLimits: true
                        }
                    }
                }
            }),
            prisma.ad.count({ where })
        ]);

        // 5. FORMATER LA RÉPONSE
        const totalPages = Math.ceil(total / take);

        const result = {
            success: true,
            data: scoredData,
            meta: {
                total,
                page: parseInt(page),
                limit: take,
                totalPages,
                hasMore: skip + scoredData.length < total,
                nextPage: skip + scoredData.length < total ? parseInt(page) + 1 : null,
                prevPage: parseInt(page) > 1 ? parseInt(page) - 1 : null
            },
            filters: {
                q: q || null,
                category: category || null,
                location: location || null,
                sortBy
            }
        };

        console.log(`✅ Recherche: ${total} résultat(s) pour les filtres`, filters);

        return result;
    }
};

function computeRelevanceScore(ad, query) {
    let score = 0;

    if (!query) return score;

    const cleanQuery = query.toLowerCase().trim();
    const terms = cleanQuery.split(/\s+/);

    // Vérifier si la query est dans le titre
    if (ad.title && ad.title.toLowerCase().includes(cleanQuery)) {
        score += 100; // Match exact dans le titre
    }

    // Vérifier chaque terme
    terms.forEach(term => {
        if (ad.details.title && ad.details.title.toLowerCase().includes(term)) {
            score += 30;
        }
        if (ad.details.description && ad.details.description.toLowerCase().includes(term)) {
            score += 20;
        }
        if (ad.searchText && ad.searchText.toLowerCase().includes(term)) {
            score += 25;
        }
    });

    // Bonus pour annonces boostées
    if (ad.isBoosted) {
        score += 50;
    }

    // Bonus pour vendeurs vérifiés
    if (ad.user?.isActive) {
        score += 30;
    }

    // Pénalité pour ancienneté (max 30 jours)
    const daysOld = Math.min(30, (new Date() - new Date(ad.createdAt)) / (1000 * 60 * 60 * 24));
    score += Math.max(0, 30 - daysOld); // +30 pour nouveau, +0 pour >30 jours

    return score;
}

module.exports = new SearchEngineService();