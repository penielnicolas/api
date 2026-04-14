const { catchAsync } = require("../../../utils/catch-async");
const partnerMarketService = require("../services/partner.market.service");

class PartnerMarketController {
    getMyStoreCategories = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const result = await partnerMarketService.getMyStoreCategories(userId);
        if (!result.success) {
            return res.status(200).json({
                success: false,
                data: [],
                returnUrl: '/vendor-onboarding?step=profile'
            });
        }
        res.status(200).json({
            success: true,
            data: result.categories
        });
    })
};

module.exports = new PartnerMarketController();