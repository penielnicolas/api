const { catchAsync } = require("../../../utils/catch-async");
const autoCategoryService = require('../services/category.service');

class AutoCategoryController {
    getCategories = catchAsync(async (req, res, next) => {
        const categories = await autoCategoryService.getCategories();
        res.status(201).json({
            success: true,
            data: categories
        });
    })
};

module.exports = new AutoCategoryController();