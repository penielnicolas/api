const feedService = require("../services/feed.service");

class FeedController {
    getFeed = catchAsync(async (req, res, next) => {
        const {
            page = 1,
            limit = 20,
            category,
            mode = 'feed',
        } = req.query

        const userId = req.user?.id
        const city = req.user?.city ?? req.query.city

        const result = await feedService.getFeed({
            userId,
            city,
            categorySlug: category,
            page: Number(page),
            limit: Number(limit),
            mode,
        })

        res.status(200).json({ success: true, ...result })
    });

    getHomeSections = catchAsync(async (req, res, next) => {
        const result = await feedService.getFeedSections({
            userId: req.user?.id,
            city: req.user?.city,
            limit: 8,
        })

        res.status(200).json({ success: true, data: result })
    })
};

module.exports = new FeedController();