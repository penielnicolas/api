const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const walletService = require("../services/wallet.service");

class WalletController {
    getWallet = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const wallet = await walletService.getWallet(userId);
        if (!wallet) {
            return next(new AppError("Aucun wallet activé", 400));
        }
        res.status(200).json({ success: true, data: wallet });
    });

    setupPin = catchAsync(async (req, res, next) => {
        const { pinCode } = req.body;
        const userId = req.user.id;

        if (!/^\d{4,6}$/.test(pinCode)) {
            return next(new AppError("Le PIN doit contenir 4 à 6 chiffres", 400));
        }

        await walletService.setupPin(userId, pinCode);
        res.status(200).json({
            success: true,
            message: "Code PIN configuré avec succès"
        });
    });

    verifyPin = catchAsync(async (req, res, next) => {
        const { pinCode } = req.body;
        const userId = req.user.id;

        await walletService.verifyPin(userId, pinCode);
        res.status(200).json({
            success: true,
            message: "PIN vérifié "
        })
    });

    deposit = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { amount } = req.body;
        const result = await walletService.deposit(userId, amount);
        res.status(200).json({ success: true, data: result });
    });

    withdraw = catchAsync(async (req, res, next) => {
        const result = await walletService.withdraw(req.user.id, req.body);
        res.status(200).json({ success: true, data: result });
    });

    escrowBlock = catchAsync(async (req, res, next) => {
        const result = await walletService.escrowBlock(req.user.id, req.body);
        res.status(200).json({ success: true, data: result });
    });

    escrowRelease = catchAsync(async (req, res, next) => {
        const result = await walletService.escrowRelease(req.user.id, req.body);
        res.status(200).json({ success: true, data: result });
    });

    escrowRefund = catchAsync(async (req, res, next) => {
        const result = await walletService.escrowRefund(req.user.id, req.body);
        res.status(200).json({ success: true, data: result });
    });

    payPlan = catchAsync(async (req, res, next) => {
        const result = await walletService.payPlan(req.user.id, req.body);
        res.status(200).json({ success: true, data: result });
    });
};

module.exports = new WalletController();