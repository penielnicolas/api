const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const categoryService = require("../services/category.service");

class CategoryController {
    getCategories = catchAsync(async (req, res, next) => {
        const result = await categoryService.getCategories();
        res.status(200).json({
            success: true,
            data: result
        });
    });

    getSubCategories = catchAsync(async (req, res, next) => {
        const { slug } = req.params;
        if (!slug) {
            return next(new AppError('Slug parameter is required', 400));
        }
        const result = await categoryService.getSubCategoriesBySlug(slug);
        res.status(200).json({
            success: true,
            data: result
        });
    });
};

module.exports = new CategoryController();