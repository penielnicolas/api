const { catchAsync } = require("../../../utils/catch-async");
const notificationsService = require("../services/notifications.service");

class NotificationController {
    register = catchAsync(async (req, res, next) => {
        const { token, platform, userAgent } = req.body
        const userId = req.user.id

        if (!token) return res.status(400).json({ error: 'token requis' })

        try {
            await notificationsService.register({
                userId,
                token,
                platform: platform ?? 'WEB',
                userAgent: userAgent ?? req.headers['user-agent'],
            })
            return res.json({ success: true })
        } catch (err) {
            console.error('[notifRoutes] register error:', err)
            return res.status(500).json({ error: 'Erreur enregistrement token' })
        }
    });

    unregister = catchAsync(async (req, res, next) => {
        const { token } = req.body;

        if (!token) return res.status(400).json({ error: 'token requis' });

        try {
            await notificationsService.unregister(token)
            return res.json({ success: true })
        } catch (err) {
            console.error('[notifRoutes] unregister error:', err)
            return res.status(500).json({ error: 'Erreur révoquation enregistrement token' })
        }
    });

    send = catchAsync(async (req, res, next) => {
        const userId = req.user?.id
        const { type, data, role = 'default', escrowTransactionId } = req.body;


        try {
            await notificationsService.send({ userId, type, data, role, escrowTransactionId })
            return res.json({ success: true })
        } catch (err) {
            console.error('[notifRoutes] unregister error:', err)
            return res.status(500).json({ error: 'Erreur révoquation enregistrement token' })
        }
    });
    getForUser = catchAsync(async (req, res, next) => {
        const userId = req.user.id
        const { page = 1, limit = 20, unread } = req.query

        const result = await notificationsService.getForUser({
            userId,
            page: Number(page),
            limit: Number(limit),
            onlyUnread: unread === 'true',
        })

        return res.status(200).json({
            success: true,
            data: result
        })
    });
    markAsRead = catchAsync(async (req, res, next) => {
        await notificationsService.markAsRead({
            notificationId: req.params.id,
            userId: req.user?.id,
        })
        return res.json({ success: true })
    });
    markAllAsRead = catchAsync(async (req, res, next) => {
        await notificationsService.markAllAsRead({
            userId: req.user?.id,
        })
        return res.json({ success: true })
    });
};

module.exports = new NotificationController();