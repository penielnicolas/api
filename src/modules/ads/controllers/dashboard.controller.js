const { catchAsync } = require("../../../utils/catch-async");
const dashboardService = require("../services/dashboard.service");

class DashboardController {
    overview = catchAsync(async (req, res, next) => {
        const userId = req.user.id

        const result = await dashboardService.overview(userId);
        res.status(200).json({
            success: true,
            data: result.data
        })
    });
};

module.exports = new DashboardController();