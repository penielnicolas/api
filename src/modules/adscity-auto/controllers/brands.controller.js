const brandsService = require("../services/brands.service");
const { catchAsync } = require("../utils/catch-async");

class BrandsController{
    getAll = catchAsync(async (req, res, next) => {
        const brands = await brandsService.getAll();
        res.json({
            role: req.apiRole,
            message: 'OK',
            data: brands
        });
    });

    create = catchAsync(async () => {});

    remove = catchAsync(async () => {});
};

module.exports = new BrandsController(); 