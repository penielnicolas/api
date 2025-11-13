
const Push = require('../../../services/push.service');
const { AppError } = require('../../../utils/app-error');
const { catchAsync } = require('../../../utils/catch-async');

exports.subscribe = catchAsync(async (req, res, next) => {
    const subscription = req.body;
    if (!subscription || !subscription.endpoint || !subscription.keys) {
        return next(new AppError("Subscription invalide", 400));
    }

    await Push.addSubscription(subscription);
    res.status(200).json({ success: true, message: "Subscription enregistrée !" });
});

exports.notify = catchAsync(async (req, res, next) => {
    const { title, body, url } = req.body;

    const payload = { title, body, url, icon: "/favicon.png" };
    await Push.sendNotification(payload);

    res.json({ message: "Notifications envoyées !" });
});