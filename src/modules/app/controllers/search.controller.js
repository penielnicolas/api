const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const searchService = require("../services/search.service");
const { catchAsync } = require("../../../utils/catch-async");

class SearchController {
    getPreviewResults = catchAsync(async (req, res, next) => {
        const { tab = 'all', q: query } = req.query; // Changé tabId en tab pour correspondre au frontend

        console.log("🔍 Paramètres reçus:", { tab, query });

        if (!query || query.trim().length === 0) {
            return res.json({
                success: true,
                data: {
                    query: '',
                    tab,
                    results: [], // Toujours un tableau
                    count: 0,
                    timestamp: new Date().toISOString()
                }
            });
        }

        try {
            let results = [];
            let count = 0;

            switch (tab) {
                case 'ads':
                    results = await searchService.searchAds(query, 8);
                    count = results.length;
                    break;

                case 'users':
                    results = await searchService.searchUsers(query, 8);
                    count = results.length;
                    break;

                case 'all':
                default:
                    const allResults = await searchService.searchAllPreview(query, 3); // 3 par catégorie
                    console.log("📊 Résultats bruts all:", allResults);

                    // Transformer l'objet en tableau plat pour le frontend
                    results = this.flattenPreviewResults(allResults);
                    count = results.length;
                    break;
            }

            console.log("✅ Données envoyées:", { results: results.slice(0, 8), count });

            res.json({
                success: true,
                data: {
                    query,
                    tab,
                    results: results.slice(0, 8), // Limiter à 8 résultats
                    count,
                    timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('❌ Erreur dans getPreviewResults:', error);
            res.status(500).json({
                success: false,
                message: 'Erreur lors de la recherche',
                error: error.message
            });
        }
    });

    getAdvancedSearch = catchAsync(async (req, res, next) => {
        const {
            q = '',
            category = '',
            location = '',
            sortBy = 'relevance',
            page = 1,
            limit = 20
        } = req.query;

        // Valider la pagination
        if (page < 1 || limit < 1 || limit > 100) {
            return next(new AppError('Paramètres de pagination invalides', 400));
        }

        const result = await searchService.getAdvancedSearch({
            q,
            category,
            location,
            sortBy,
            page: parseInt(page),
            limit: parseInt(limit)
        });

        if (!result.success) {
            return next(new AppError("Erruer lors de la recherche", 500));
        }

        res.status(200).json({
            success: true,
            data: result.data,
            meta: result.meta,
        });
    });

    performGlobalSearch = catchAsync(async (req, res, next) => {
        const {
            q: query,
            limit = 20,
            offset = 0,
            sortBy = 'relevance',
            ...filters
        } = req.query;

        // Construction de la requête de recherche
        const searchOptions = {
            query,
            limit: parseInt(limit),
            offset: parseInt(offset),
            sortBy,
            filters: parseFilters(filters),
            userId: req.user?.id
        };

        // Exécution de la recherche
        const searchResults = await performSearch(searchOptions);

        // Sauvegarde dans l'historique si utilisateur connecté
        if (req.user) {
            await saveSearchToHistory(req.user.id, query, searchResults.count);
        }

        res.json({
            success: true,
            data: {
                query,
                results: searchResults.results,
                totalCount: searchResults.totalCount,
                hasMore: searchResults.hasMore,
                currentPage: Math.floor(offset / limit) + 1,
                totalPages: Math.ceil(searchResults.totalCount / limit),
                filters: searchOptions.filters,
                timestamp: new Date().toISOString()
            }
        });
    });

    getSearchSuggestions = catchAsync(async (req, res, next) => {
        const { q: query, tab } = req.query;

        if (!query || query.length < 2) {
            return res.json({
                success: true,
                data: { suggestions: [] }
            });
        }

        const suggestions = await generateSuggestions(query, tab);

        res.json({
            success: true,
            data: {
                query,
                suggestions,
                count: suggestions.length
            }
        });
    });

    getSearchHistory = catchAsync(async (req, res, next) => {
        const userId = req.user.id; // Récupéré du middleware authenticate

        const searchHistory = await prisma.adsSearchHistory.findMany({
            where: { userId: userId },
            orderBy: { createdAt: 'desc' },
            take: 10 // Limiter aux 10 dernières recherches
        });

        // Extraire seulement les queries pour la compatibilité frontend
        const queries = searchHistory.map(item => item.query);

        res.json({
            success: true,
            message: "Search history fetched successfully",
            data: queries
        });
    });

    saveSearchHistory = catchAsync(async (req, res, next) => {
        const { query } = req.body;
        const userId = req.user.id;

        if (!query || !query.trim()) {
            return next(new AppError("Search Query is missing", 400));
        }

        // Vérifier si la recherche existe déjà récemment
        const existingSearch = await prisma.adsSearchHistory.findFirst({
            where: {
                userId: userId,
                query: query.trim()
            },
            orderBy: { createdAt: 'desc' }
        });

        // Si la recherche existe déjà dans les dernières 24h, on la met à jour
        if (existingSearch) {
            await prisma.adsSearchHistory.update({
                where: { id: existingSearch.id },
                data: { createdAt: new Date() }
            });
        } else {
            // Sinon, créer une nouvelle entrée
            await prisma.adsSearchHistory.create({
                data: {
                    query: query.trim(),
                    userId: userId
                }
            });

            // Supprimer les anciennes recherches si plus de 10
            const userSearches = await prisma.adsSearchHistory.findMany({
                where: { userId: userId },
                orderBy: { createdAt: 'desc' }
            });

            if (userSearches.length > 10) {
                const searchesToDelete = userSearches.slice(10);
                await prisma.adsSearchHistory.deleteMany({
                    where: {
                        id: { in: searchesToDelete.map(search => search.id) }
                    }
                });
            }
        }

        res.json({
            success: true,
            message: "Search Query stored successfully",
        });
    });

    clearSearchHistory = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        await prisma.adsSearchHistory.deleteMany({
            where: { userId: userId }
        });

        res.json({
            success: true,
            message: "Search history cleared successfully"
        });
    });

    removeSearchHistoryItem = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { query } = req.body;

        await prisma.adsSearchHistory.deleteMany({
            where: {
                userId: userId,
                query: query
            }
        });

        res.json({
            success: true,
            message: "Search item removed successfully"
        });
    });
};



// Helper pour parser les filtres
const parseFilters = (filters) => {
    const parsed = {};
    Object.entries(filters).forEach(([key, value]) => {
        if (key.startsWith('filter[') && key.endsWith(']')) {
            const filterKey = key.slice(7, -1);
            parsed[filterKey] = value;
        }
    });
    return parsed;
};




// Helper pour aplatir les résultats de l'onglet "all"
exports.flattenPreviewResults = (allResults) => {
    if (!allResults || typeof allResults !== 'object') return [];

    const flattened = [];

    // Parcourir toutes les catégories
    Object.values(allResults).forEach(category => {
        if (category && category.results && Array.isArray(category.results)) {
            // Ajouter un indicateur de type à chaque résultat
            const typedResults = category.results.map(result => ({
                ...result,
                _category: category.type // Garder trace de la catégorie
            }));
            flattened.push(...typedResults);
        }
    });

    return flattened;
};

// Helper pour calculer le total
exports.calculateTotalCount = (allResults) => {
    if (!allResults || typeof allResults !== 'object') return 0;

    return Object.values(allResults).reduce((total, category) => {
        return total + (category.results ? category.results.length : 0);
    }, 0);
};

module.exports = new SearchController();