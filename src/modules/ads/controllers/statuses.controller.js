const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const statusesService = require("../services/statuses.service");

class StatusesController {
    getStatuses = catchAsync(async (req, res, next) => {
        const statuses = await statusesService.getStatuses();
        if (statuses.length === 0) {
            return next(new AppError("Aucun status trouvé", 400));
        }

        res.status(200).json({
            success: true,
            data: statuses
        })
    });

    myStatuses = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const statuses = await statusesService.myStatuses(userId);
        res.status(200).json({
            success: true,
            ...statuses
        });
    });

    myActiveStatuses = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const activeStatuses = await statusesService.myActiveStatuses(userId);
        res.status(200).json({
            success: true,
            data: activeStatuses
        });
    });

    myExpiredStatuses = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const expiredStatuses = await statusesService.myExpiredStatuses(userId);
        res.status(200).json({
            success: true,
            data: expiredStatuses
        });
    });

    createStatus = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const {
            type,
            caption,
            imageUrl,
            backgroundColor,
            textColor
        } = req.body;

        const newStatus = await statusesService.createStatus({
            userId,
            type,
            caption,
            imageUrl,
            backgroundColor,
            textColor
        });

        res.status(200).json({
            success: true,
            data: newStatus
        });
    });

    deleteStatus = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { statusId } = req.params;

        await statusesService.deleteStatus(userId, statusId);
        res.status(200).json({
            success: true,
            message: `status with ID: ${statusId} softly desactivated`
        });
    });

    viewStatus = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { statusId } = req.params;
    });
};

module.exports = new StatusesController();