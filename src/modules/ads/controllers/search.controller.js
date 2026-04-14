const { catchAsync } = require("../../../utils/catch-async");
const feedEventService = require("../../account/services/feed-event.service");
const searchService = require("../services/search.service");

class SearchController {
    getSuggestions = catchAsync(async (req, res, next) => {
        const { q = '' } = req.query

        if (!q || q.length < 2) {
            return res.status(200).json({ success: true, data: [] })
        }

        const suggestions = await searchService.getSuggestions(q)

        return res.status(200).json({ success: true, data: suggestions })
    });

    search = catchAsync(async (req, res, next) => {
        const {
            q,
            category,
            city,
            minPrice,
            maxPrice,
            page = 1,
            limit = 20,
        } = req.query

        if (!q?.trim()) {
            return res.status(400).json({ error: 'Paramètre q requis' })
        }

        const result = await searchService.search({
            q,
            category,
            city,
            minPrice: minPrice ? Number(minPrice) : null,
            maxPrice: maxPrice ? Number(maxPrice) : null,
            page: Number(page),
            limit: Math.min(Number(limit), 50),
        })

        // Logger la recherche (non bloquant)
        setImmediate(() => {
            searchService.logSearch({
                query: q,
                userId: req.user?.id ?? null,
                category,
                city,
                resultCount: result.total,
            }).catch(() => { })

            // Log dans UserEvent pour le feed
            if (req.user?.id && category) {
                feedEventService.logEvent({
                    userId: req.user.id,
                    type: 'SEARCH_CLICK',
                    categorySlug: category,
                    source: 'search',
                }).catch(() => { })
            }
        })

        return res.status(200).json({ success: true, data: result })
    });

    searchPeople = catchAsync(async (req, res) => {
        const { q, page = 1, limit = 20 } = req.query;

        if (!q?.trim()) {
            return res.status(400).json({ success: false, error: 'Paramètre q requis' });
        }

        const result = await searchService.searchPeople({
            q,
            page: Number(page),
            limit: Math.min(Number(limit), 50),
        });

        return res.status(200).json({ success: true, data: result });
    });

    // GET /search/stories?q=...&page=...
    searchStories = catchAsync(async (req, res) => {
        const userId = req.user.id;
        const { q, page = 1, limit = 20 } = req.query;

        if (!q?.trim()) {
            return res.status(400).json({ success: false, error: 'Paramètre q requis' });
        }

        const result = await searchService.searchStories({
            q,
            page: Number(page),
            limit: Math.min(Number(limit), 50),
            userId,
        });

        return res.status(200).json({ success: true, data: result });
    });

    logClick = catchAsync(async (req, res) => {
        const { query, adId, category, city } = req.body;

        res.status(200).json({ success: true });

        setImmediate(() => {
            searchService.logSearch({
                query,
                userId: req.user?.id ?? null,
                category,
                city,
                clickedAdId: adId,
            }).catch(() => { })

            if (req.user?.id && adId) {
                feedEventService.logEvent({
                    userId: req.user.id,
                    type: 'CLICK',
                    adId,
                    source: 'search',
                }).catch(() => { });
            };
        });
    })
};

module.exports = new SearchController();