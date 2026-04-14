const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const analyticsService = require("../services/analytics.service");

class AnalyticsController {
    getData = catchAsync(async (req, res, next) => {
        const result = await analyticsService.getData();
        if (result.length === 0) {
            return next(new AppError("No analytics data found", 400));
        }

        res.status(200).json({
            success: true,
            data: result
        })
    })

    collectEvent = catchAsync(async (req, res, next) => {
        console.log(req.body)
        const {
            eventName,
            timestamp,
            subdomain,
            pageUrl,
            referrer,
            device,
            pageType,
            category,
            city
        } = req.body

        // validation minimale (anti-bruit)
        if (!eventName || !subdomain || !pageUrl || !device) {
            return res.status(400).end();
        }

        await analyticsService.collectEvent({
            eventName,
            timestamp,
            subdomain,
            pageUrl,
            referrer,
            device,
            pageType,
            category,
            city
        });

        res.status(204).end();
    });

    viewPost = catchAsync(async (req, res, next) => {
        const { postId, source } = req.body;

        if (!postId) return res.sendStatus(204);
    });

    clickPost = catchAsync(async (req, res, next) => { });
};

module.exports = new AnalyticsController();