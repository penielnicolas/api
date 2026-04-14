const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const catalogService = require("../services/catalog.service");

class CatalogController {
    getCatalog = catchAsync(async (req, res, next) => {
        const catalog = await catalogService.getCatalog();
        // if (catalog.length === 0) {
        //     return next(new AppError("Aucune catégorie dans le catalogue", 400));
        // }

        res.status(200).json({
            success: true,
            data: catalog
        });
    });
};

module.exports = new CatalogController();