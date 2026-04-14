const locationsService = require("../services/locations.service");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");

class LocationsController {
    getCounties = catchAsync(async (req, res, next) => {
        const countries = await locationsService.getCounties();

        res.status(200).json({
            success: true,
            data: countries
        });
    });

    getCitiesByCountry = catchAsync(async (req, res, next) => {
        const { countryCode } = req.params;
        const cities = await locationsService.getCitiesByCountry(countryCode);

        res.status(200).json({
            success: true,
            data: cities
        });
    });

    getCities = catchAsync(async (req, res, next) => {
        const cities = await locationsService.getCities();

        res.status(200).json({
            success: true,
            data: cities
        });
    });

    getDistricts = catchAsync(async (req, res, next) => {
        const { cityName } = req.params;
        if (!cityName) {
            return next(new AppError('cityName is required', 400));
        }

        const districts = await locationsService.getDistricts(cityName);
        res.status(200).json({
            success: true,
            data: districts
        });
    });
};

module.exports = new LocationsController();