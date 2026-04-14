const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const supportService = require("../services/support.service");

class SupportController {
    getTopicId = catchAsync(async (req, res, next) => {
        const { slug } = req.params;

        if (!slug) {
            return next(new AppError("Slug du sujet manquant", 400));
        }

        const topic = await supportService.getTopicId(slug);

        res.status(200).json({
            success: true,
            data: { topic }
        });
    });

    searchArticles = catchAsync(async (req, res, next) => {
        const { search, section, topic, limit = 10, page = 1 } = req.query;

        const result = await supportService.searchArticles({
            search,
            sectionSlug: section,
            topicSlug: topic,
            limit: parseInt(limit),
            page: parseInt(page)
        });

        res.json({
            success: true,
            data: result.articles,
            meta: {
                total: result.total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(result.total / parseInt(limit))
            }
        });
    });

    getArticleById = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        const article = await supportService.getArticleById(id);

        if (!article) {
            return next(new AppError("Article non trouvé", 404));
        }

        // Incrémenter le compteur de vues
        // await supportService.incrementArticleViews(id);

        res.json({
            success: true,
            data: article
        });
    });

    getSections = catchAsync(async (req, res, next) => {
        const sections = await supportService.getSections();
        res.status(200).json({
            success: true,
            data: sections
        });
    });

    getSectionBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;

        const section = await supportService.getSectionBySlug(slug);

        if (!section) {
            return next(new AppError("Section non trouvée", 404));
        }

        res.json({
            success: true,
            data: section
        });
    });

    getTopicWithArticles = catchAsync(async (req, res, next) => {
        const { slug } = req.params;
        console.log("topic with articles ", slug)
        const topic = await supportService.getTopicWithArticles(slug);

        if (!topic) {
            return next(new AppError("Topic non trouvé", 404));
        }

        // Incrémenter le compteur de vues (optionnel)
        // await supportService.incrementTopicViews(topic.id);

        res.json({
            success: true,
            data: topic
        });
    });
};

module.exports = new SupportController();