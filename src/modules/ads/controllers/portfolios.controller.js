const { catchAsync } = require("../../../utils/catch-async");
const portfoliosService = require("../services/portfolios.service");

class PortfoliosController {
    getPortfolios = catchAsync(async (req, res, next) => {
        const portfolios = await portfoliosService.getPortfolios();

        res.status(201).json({
            success: true,
            data: portfolios
        });
    });

    checkHasUserPortfolio = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const hasPortfolio = await portfoliosService.checkHasUserPortfolio(userId);

        res.status(201).json({
            success: true,
            data: !!hasPortfolio
        });
    });

    getUserPortfolio = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const portfolio = await portfoliosService.getUserPortfolio(userId);

        res.status(201).json({
            success: true,
            data: portfolio
        });
    });

    create = catchAsync(async (req, res, next) => { });
};

module.exports = new PortfoliosController();