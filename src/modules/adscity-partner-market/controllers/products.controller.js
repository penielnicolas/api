const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const productsService = require("../services/products.service");

class ProductsController {
    createDraft = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { product } = req.body;
    });

    getProductForm = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { category } = req.query;

        if (!category) {
            return next(new AppError("Catégorie requise", 400));
        }

        const formSchema = await productsService.getFormByCategory(userId, category);

        res.status(200).json({
            success: true,
            data: formSchema
        });
    });
};

module.exports = new ProductsController();