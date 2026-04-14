const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const formsService = require("../services/forms.service");

class FormsController {

    getForm = catchAsync(async (req, res, next) => {
        const { postType, realEstateType } = req.params;

        if (!postType || !realEstateType) {
            return next(new AppError('Les paramètres "postType" et "realEstateType" sont requis', 400));
        }

        const modules = await formsService.getForm(postType, realEstateType);

        res.status(200).json({
            success: true,
            form: modules
        });
    });

    getFormByKey = catchAsync(async (req, res, next) => {
        const { key } = req.query;

        if (!key) {
            return next(new AppError('Le paramètre "key" est requis', 400));
        }

        const form = await formsService.getFormByKey(key);

         res.status(200).json({
            success: true,
            data: form
        });
    });
};

module.exports = new FormsController();