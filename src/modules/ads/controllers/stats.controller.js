const { catchAsync } = require("../../../utils/catch-async");
const statsService = require("../services/stats.service");

class StatsController {
    // Statistiques globales de l'utilisateur
    getAdsStats = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { period = 'week' } = req.query;
        const stats = await statsService.getAdsStats(userId, period);
        res.json({ success: true, data: stats });
    });

    // Statistiques pour une annonce spécifique
    getAdStatsById = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { adId } = req.params;
        const { period = 'week' } = req.query;
        const stats = await statsService.getAdStatsById(userId, adId, period);
        res.json({ success: true, data: stats });
    });
}

module.exports = new StatsController();