const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const { ROLES } = require("../../../utils/roles");
const adsService = require("../services/ads.service");

class AdsController {
    getAds = catchAsync(async (req, res, next) => {
        const role = req.user.role;
        const { page = 1, limit = 10, status, search } = req.query;

        if (![ROLES.AD_MODERATOR, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
            return next(new AppError("Permission insuffisante", 403));
        }

        const items = await adsService.getAds({ page, limit, status, search });
        res.status(200).json({ success: true, data: items })
    });

    pending = catchAsync(async (req, res, next) => {
        const role = req.user.role;

        if (![ROLES.AD_MODERATOR, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(role)) {
            return next(new AppError("Permission insuffisante", 403));
        }
    });

    approve = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        const moderatorId = req.user.id;
        const ad = await adsService.approve(id, moderatorId);
        res.json({ success: true, data: ad });
    });

    reject = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        const { reason } = req.body;
        const moderatorId = req.user.id;
        const ad = await adsService.reject(id, moderatorId, reason);
        res.json({ success: true, data: ad });
    });

    stats = catchAsync(async (req, res, next) => { });
};

module.exports = new AdsController();