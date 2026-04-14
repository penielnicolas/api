const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const plansService = require("../services/plans.service");

class PlansController {
    getAllPlans = catchAsync(async (req, res, next) => {
        const allPlans = await plansService.getAllPlans();
        res.status(200).json({
            success: true,
            data: allPlans
        })
    });

    getPlanBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;
        const plan = await plansService.getPlanBySlug(slug);
        res.status(200).json({
            success: true,
            data: plan
        })
    });

    getUserQuotas = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        console.log(userId)
        const quotas = await plansService.getUserQuotas(userId);
        res.json({ success: true, data: quotas });
    });

    createSubscription = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { planId, duration, paymentMethod } = req.body;
        const result = await plansService.createSubscription(planId, duration, paymentMethod, userId);
        res.status(200).json({
            success: true,
            subscription: result.subscription,
            paymentUrl: result.paymentUrl
        })
    });

    getActiveSubscription = catchAsync(async (req, res, next) => {
        const { userId } = req.params;

        // Vérifier que l'utilisateur a le droit de voir cette boutique (soit lui-même, soit admin)
        if (req.user.id !== userId && req.user.role !== 'ADMIN') {
            return next(new AppError('Non autorisé', 403));
        }
        const result = await plansService.getActiveSubscription(userId);
        res.status(200).json({
            success: true,
            data: result
        })

    });
};

module.exports = new PlansController();