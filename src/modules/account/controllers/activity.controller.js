const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const activityService = require("../services/activity.service");

class ActivityController {
    get = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { limit = 50 } = req.query;

        const activities = await activityService.get(userId, parseInt(limit));

        if (activities.length === 0) {
            return next(new AppError(
                "Aucune activité trouvé",
                404
            ));
        }

        res.status(200).json({
            success: true,
            message: "Activités trouvées",
            data: activities,
        });
    });

    track = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { pageData, technicalData } = req.body;

        // Inclure l'IP réelle de la requête
        const enhancedTechnicalData = {
            ...technicalData,
            realIp: req.ip // IP réelle du client
        };

        const activity = await activityService.track(userId, pageData, enhancedTechnicalData, req);

        if (!activity) {
            return next(new AppError(
                "Echec du log d'activité",
                404
            ));
        }

        res.status(200).json({
            success: true,
            message: "Activité loggée",
            data: activity
        });
    });

    delete = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { activityId } = req.params;

        if (!activityId) {
            return next(new AppError(
                "ID de l'activité manquant",
                400
            ));
        }

        await activityService.delete(userId, activityId);

        res.status(200).json({
            success: true,
            message: "Activitée supprimée"
        });
    });

    clear = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        await activityService.clear(userId);

        res.status(200).json({
            success: true,
            message: "Toutes les activités supprimées",
        })
    });

    export = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { activityId } = req.params;

        await activityService.export(userId, activityId);

        res.status(200).json({
            success: true,
            message: "Activité exportée",
        })
    });

    exportAll = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { password } = req.body;

        if (!password) {
            return next(new AppError('Mot de passe requis', 400));
        }

        await activityService.export(userId, password);

        res.status(200).json({
            success: true,
            message: "Toutes les activités exportées",
        })
    });
};

module.exports = new ActivityController();