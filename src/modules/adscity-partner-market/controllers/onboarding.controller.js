const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const onboardingService = require("../services/onboarding.service");

class OnboardingController {
    createDraft = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { step, form } = req.body;

        if (!step || !form) {
            return next(new AppError("Step and form data are required", 400));
        }

        const result = await onboardingService.createDraft(userId, step, form);
        res.status(201).json({
            success: true,
            data: result
        });
    });

    getDraft = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const draft = await onboardingService.getDraft(userId);
        if (!draft) {
            return next(new AppError("No draft found for this user", 404));
        }
        res.status(200).json({
            success: true,
            exists: true,
            step: draft.step,
            form: draft.payload
        });
    });

    createVendor = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const { identity, store, kyc } = req.body;

        // 🧪 Validation basique
        if (!identity || !store || !kyc) {
            return next(new AppError("Données incomplètes", 400));
        }

        if (!kyc.idDocumentPublicId || !kyc.selfieDocumentPublicId) {
            return next(new AppError("Documents KYC requis", 400));
        }

        const vendor = await onboardingService.createVendor({ userId, store, kyc });

        return res.status(201).json({
            success: true,
            vendorId: vendor.id,
            status: vendor.status
        });
    });
};

module.exports = new OnboardingController();