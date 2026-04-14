const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const packsService = require("../services/packs.service");

class PackController {
    getAllPacks = catchAsync(async (req, res) => {
        const packs = await packsService.getAllActivePacks();
        res.json({ success: true, data: packs });
    });

    purchasePack = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { adId, packId, paymentMethod } = req.body;

        if (!adId || !packId) {
            return next(new AppError('adId et packId requis', 400));
        }

        const purchase = await packsService.purchasePack({
            userId,
            adId,
            packId,
            paymentMethod
        });

        res.status(201).json({ success: true, data: purchase });
    });

    getAdPacks = catchAsync(async (req, res) => {
        const { adId } = req.params;
        const packs = await packsService.getActivePacksForAd(adId);
        res.json({ success: true, data: packs });
    });
};

module.exports = new PackController();