const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const supportService = require("../services/support.service");

class SupportController {
    drafts = catchAsync(async (req, res, next) => {

    });

    tickets = catchAsync(async (req, res, next) => { });

    stats = catchAsync(async (req, res, next) => {
        const stats = await supportService.getStats();
        res.status(200).json({
            success: true,
            data: stats
        });
    });

    getArticles = catchAsync(async (req, res, next) => {
        const articles = await supportService.getArticles();

        if (!articles || articles.length === 0) {
            return next(new AppError("Aucun article trouvé", 404));
        }

        res.status(200).json({
            success: true,
            data: articles
        });
    });

    getCategories = catchAsync(async (req, res, next) => {
        const categories = await supportService.getCategories();

        if (!categories || categories.length === 0) {
            return next(new AppError("Aucune catégories trouvé", 404));
        }

        res.status(200).json({
            success: true,
            data: categories
        });
    });

    getArticleById = catchAsync(async (req, res, next) => {
        const { id } = req.params;

        if (!id) {
            return next(new AppError("ID de l'article est requis", 400));
        }
        const article = await supportService.getArticleById(id);
        if (!article) {
            return next(new AppError("Article non trouvé", 404));
        }
        res.status(200).json({
            success: true,
            data: article
        });
    });

    create = catchAsync(async (req, res, next) => {
        const article = await supportService.createArticle(req.body);
        res.status(200).json({
            success: true,
            data: article
        })
    });

    update = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        const article = await supportService.updateArticle(id, req.body);
        res.status(200).json({
            success: true,
            data: article
        })
    });

    publish = catchAsync(async (req, res, next) => { });
};

module.exports = new SupportController();