const { catchAsync } = require("../../../utils/catch-async");

class StatsController {
    getStats = catchAsync(async (req, res, next) => { });

    getDashboard = catchAsync(async (req, res, next) => { });
};

module.exports = new StatsController();