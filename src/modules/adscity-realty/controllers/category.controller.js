const { catchAsync } = require("../../../utils/catch-async");
const categoryService = require("../services/category.service");

class CategoryRouter {
    getCategories = catchAsync(async (req, res, next) => {
        const categories = await categoryService.getCategories();
        res.status(200).json({
            success: true,
            data: categories
        })
    });
};

module.exports = new CategoryRouter();