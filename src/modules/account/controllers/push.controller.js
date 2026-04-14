const { catchAsync } = require("../../../utils/catch-async");
const { prisma } = require('../../../config/database');
const { AppError } = require('../../../utils/app-error');
const pushService = require('../services/push.service');

class PushController {
    subscribe = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { subscription } = req.body;

        if (!subscription || !subscription.endpoint) {
            return next(new AppError('Subscription invalide', 400));
        }

        const savedSubscription = await pushService.subscribe(userId, subscription, req);

        res.status(201).json({
            success: true,
            message: 'Subscription enregistrée',
            data: savedSubscription
        });
    });

    notify = catchAsync(async (req, res, next) => {
        const { userId, title, body, url, image } = req.body;
        const senderId = req.user.id;
        const payload = { userId, title, body, url, image };

        const results = await pushService.notify(senderId, payload);

        res.json({
            success: true,
            message: 'Notification envoyée',
            data: {
                sentTo: userId,
                results: results.length
            }
        });
    });

    // deleteSubscription = catchAsync(async (req, res, next) => {
    //     const { userId } = req.params;
    //     const currentUserId = req.user.id;

    //     // Vérifier que l'utilisateur supprime ses propres subscriptions
    //     if (userId !== currentUserId) {
    //         return next(new AppError('Non autorisé', 403));
    //     }

    //     await prisma.pushSubscription.updateMany({
    //         where: {
    //             userId: userId,
    //             isActive: true
    //         },
    //         data: {
    //             isActive: false,
    //             updatedAt: new Date()
    //         }
    //     });

    //     res.json({
    //         success: true,
    //         message: 'Subscriptions désactivées'
    //     });
    // });

    // deleteSpecificSubscription = catchAsync(async (req, res, next) => {
    //     const { subscriptionId } = req.params;
    //     const userId = req.user.id;

    //     const subscription = await prisma.pushSubscription.findFirst({
    //         where: {
    //             id: subscriptionId,
    //             userId: userId
    //         }
    //     });

    //     if (!subscription) {
    //         return next(new AppError('Subscription non trouvée', 404));
    //     }

    //     await prisma.pushSubscription.update({
    //         where: { id: subscriptionId },
    //         data: {
    //             isActive: false,
    //             updatedAt: new Date()
    //         }
    //     });

    //     res.json({
    //         success: true,
    //         message: 'Subscription désactivée'
    //     });
    // });

    getUserSubscriptions = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: userId,
                isActive: true
            },
            select: {
                id: true,
                endpoint: true,
                userAgent: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        res.json({
            success: true,
            data: {
                subscriptions,
                count: subscriptions.length
            }
        });
    });

    verify = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { subscription } = req.body;

        if (!subscription || !subscription.endpoint) {
            return next(new AppError('Subscription invalide', 400));
        }

        const isValid = await pushService.verify(userId, subscription);

        res.json({
            success: true,
            data: {
                isValid
            }
        });
    });
};

module.exports = new PushController();
