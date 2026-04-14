const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const categoryService = require("../services/category.service");

class CategoryController {
    getCategories = catchAsync(async (req, res, next) => {
        const categories = await categoryService.getCategories();

        // Format pour arborescence front-end
        
        res.status(200).json({
            success: true,
            data: categories
        });
    });

    getCategoryBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;
        if (!slug) {
            return next(new AppError("Paramètre manquant", 400));
        }
        const category = await categoryService.getCategoryBySlug(slug);
        res.status(200).json({
            success: true,
            data: category
        });
    });
};

module.exports = new CategoryController();