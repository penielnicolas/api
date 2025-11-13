const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");

exports.getWallet = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    const wallet = await prisma.wallet.findUnique({
        where: { userId: userId },
    });

    if (!wallet) {
        return next(new AppError("No wallet for this user was found", 404));
    }

    res.json({
        success: true,
        data: wallet,
        message: "Wallet Data successfully fetched"
    });
});

exports.getWalletTransactions = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    // Check whether wallet exists
    const walletExists = await prisma.wallet.findUnique({
        where: { id: id },
    });

    if (!walletExists) {
        return next(new AppError("No wallet found", 404));
    }

    // Get transactions
    const transactions = await prisma.wallet.findUnique({
        where: { id: walletExists.id },
        select: {
            transactions: true
        }
    });

    res.json({
        success: true,
        data: transactions,
        message: "Wallet Transaction Data successfully fetched"
    });
});

exports.getWalletPayoutMethod = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    // Check whether wallet exists
    const walletExists = await prisma.wallet.findUnique({
        where: { id: id },
    });

    if (!walletExists) {
        return next(new AppError("No wallet found", 404));
    }

    // Get payout methods
    const payoutMethods = await prisma.wallet.findUnique({
        where: { id: walletExists.id },
        select: {
            payoutMethods: true
        }
    });

    res.json({
        success: true,
        data: payoutMethods,
        message: "Wallet Payout Methods successfully fetched"
    });
});