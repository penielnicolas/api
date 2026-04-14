const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const subscriptionService = require("../services/subscription.service");

class SubscriptionController {
    getPlans = catchAsync(async (req, res, next) => {
        const plans = await subscriptionService.getPlans();
        if (plans.length === 0) {
            return next(new AppError("Aucun plan trouvé", 400));
        }
        res.status(201).json({
            success: true,
            data: plans
        });
    });

    my = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const subscription = await subscriptionService.my(userId);
        res.status(201).json({
            success: true,
            data: subscription
        });
    });
};

module.exports = new SubscriptionController();