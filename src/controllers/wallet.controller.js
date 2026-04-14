const { prisma } = require("../config/database");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");
const { hashPassword, comparePassword } = require("../utils/jwt");

// Types de transaction
const TransactionType = {
    DEPOSIT: 'DEPOSIT',
    WITHDRAWAL: 'WITHDRAWAL',
    TRANSFER: 'TRANSFER',
    PAYMENT: 'PAYMENT',
    REFUND: 'REFUND',
    BONUS: 'BONUS'
};

const TransactionStatus = {
    PENDING: 'PENDING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
    CANCELLED: 'CANCELLED'
};

const PayoutMethodType = {
    BANK_TRANSFER: 'BANK_TRANSFER',
    MOBILE_MONEY: 'MOBILE_MONEY',
    PAYPAL: 'PAYPAL'
};

// 🔹 Récupérer le wallet de l'utilisateur
exports.getWallet = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    let wallet = await prisma.wallet.findUnique({
        where: { userId },
        include: {
            transactions: {
                take: 5,
                orderBy: { createdAt: 'desc' },
                select: {
                    id: true,
                    amount: true,
                    type: true,
                    status: true,
                    description: true,
                    createdAt: true
                }
            },
            payoutMethods: {
                where: { isActive: true },
                select: {
                    id: true,
                    methodType: true,
                    isDefault: true,
                    isVerified: true
                }
            }
        }
    });

    // Créer le wallet s'il n'existe pas
    if (!wallet) {
        wallet = await prisma.wallet.create({
            data: {
                userId,
                balance: 0,
                totalEarned: 0,
                totalSpent: 0,
                currency: 'XOF'
            },
            include: {
                transactions: true,
                payoutMethods: true
            }
        });
    }

    res.json({
        success: true,
        data: {
            wallet: {
                id: wallet.id,
                balance: wallet.balance,
                totalEarned: wallet.totalEarned,
                totalSpent: wallet.totalSpent,
                currency: wallet.currency,
                isActive: wallet.isActive,
                hasPin: !!wallet.pinCode
            },
            recentTransactions: wallet.transactions,
            payoutMethods: wallet.payoutMethods
        }
    });
});

// 🔹 Configurer le code PIN
exports.setupPin = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { pin } = req.body;

    if (!pin || pin.length !== 4) {
        return next(new AppError('Le code PIN doit contenir 4 chiffres', 400));
    }

    const hashedPin = await hashPassword(pin);

    await prisma.wallet.update({
        where: { userId },
        data: { pinCode: hashedPin }
    });

    res.json({
        success: true,
        message: 'Code PIN configuré avec succès'
    });
});

// 🔹 Vérifier le code PIN
exports.verifyPin = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { pin } = req.body;

    const wallet = await prisma.wallet.findUnique({
        where: { userId },
        select: { pinCode: true }
    });

    if (!wallet || !wallet.pinCode) {
        return next(new AppError('Aucun code PIN configuré', 400));
    }

    const isValid = await comparePassword(pin, wallet.pinCode);

    if (!isValid) {
        return next(new AppError('Code PIN incorrect', 401));
    }

    res.json({
        success: true,
        message: 'Code PIN vérifié avec succès'
    });
});

// 🔹 Récupérer l'historique des transactions
exports.getTransactions = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { page = 1, limit = 20, type, status } = req.query;

    const skip = (page - 1) * limit;

    const where = {
        wallet: { userId }
    };

    if (type) where.type = type;
    if (status) where.status = status;

    const [transactions, total] = await Promise.all([
        prisma.transaction.findMany({
            where,
            skip,
            take: parseInt(limit),
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                amount: true,
                type: true,
                status: true,
                description: true,
                feeAmount: true,
                netAmount: true,
                createdAt: true,
                processedAt: true,
                metadata: true
            }
        }),
        prisma.transaction.count({ where })
    ]);

    res.json({
        success: true,
        data: {
            transactions,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        }
    });
});

exports.getTransactionById = catchAsync(async (req, res, next) => { });

// 🔹 Dépôt d'argent
exports.deposit = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { amount, description = 'Dépôt de fonds' } = req.body;

    if (amount <= 0) {
        return next(new AppError('Le montant doit être positif', 400));
    }

    const transaction = await prisma.$transaction(async (tx) => {
        // Créer la transaction
        const newTransaction = await tx.transaction.create({
            data: {
                wallet: { connect: { userId } },
                amount: amount,
                type: TransactionType.DEPOSIT,
                status: TransactionStatus.PENDING,
                description,
                netAmount: amount,
                feeAmount: 0
            }
        });

        return newTransaction;
    });

    // Ici, vous intégreriez avec votre passerelle de paiement (Stripe, PayPal, etc.)
    // Pour l'exemple, on marque directement comme complété
    await prisma.$transaction(async (tx) => {
        await tx.transaction.update({
            where: { id: transaction.id },
            data: {
                status: TransactionStatus.COMPLETED,
                processedAt: new Date()
            }
        });

        await tx.wallet.update({
            where: { userId },
            data: {
                balance: { increment: amount },
                totalEarned: { increment: amount }
            }
        });
    });

    res.json({
        success: true,
        message: 'Dépôt initié avec succès',
        data: {
            transactionId: transaction.id,
            amount: amount,
            status: TransactionStatus.COMPLETED
        }
    });
});

// 🔹 Retrait d'argent
exports.withdraw = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { amount, payoutMethodId, description = 'Retrait de fonds' } = req.body;

    if (amount <= 0) {
        return next(new AppError('Le montant doit être positif', 400));
    }

    const transaction = await prisma.$transaction(async (tx) => {
        // Vérifier le solde
        const wallet = await tx.wallet.findUnique({
            where: { userId },
            select: { balance: true }
        });

        if (wallet.balance < amount) {
            throw new AppError('Solde insuffisant', 400);
        }

        // Vérifier la méthode de paiement
        const payoutMethod = await tx.payoutMethod.findFirst({
            where: {
                id: payoutMethodId,
                walletId: wallet.id,
                isVerified: true
            }
        });

        if (!payoutMethod) {
            throw new AppError('Méthode de paiement invalide ou non vérifiée', 400);
        }

        // Calculer les frais (exemple: 1%)
        const feeAmount = amount * 0.01;
        const netAmount = amount - feeAmount;

        // Créer la transaction
        const newTransaction = await tx.transaction.create({
            data: {
                wallet: { connect: { id: wallet.id } },
                amount: amount,
                type: TransactionType.WITHDRAWAL,
                status: TransactionStatus.PENDING,
                description,
                netAmount: netAmount,
                feeAmount: feeAmount,
                metadata: { payoutMethodId }
            }
        });

        // Mettre à jour le solde
        await tx.wallet.update({
            where: { id: wallet.id },
            data: {
                balance: { decrement: amount },
                totalSpent: { increment: amount }
            }
        });

        return newTransaction;
    });

    // Ici, vous intégreriez avec votre service de paiement
    // Pour l'exemple, on simule un traitement réussi
    setTimeout(async () => {
        await prisma.transaction.update({
            where: { id: transaction.id },
            data: {
                status: TransactionStatus.COMPLETED,
                processedAt: new Date()
            }
        });
    }, 5000);

    res.json({
        success: true,
        message: 'Retrait initié avec succès',
        data: {
            transactionId: transaction.id,
            amount: transaction.amount,
            netAmount: transaction.netAmount,
            feeAmount: transaction.feeAmount,
            status: TransactionStatus.PENDING
        }
    });
});

// 🔹 Transfert d'argent entre utilisateurs
exports.transfer = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { amount, recipientId, description = 'Transfert' } = req.body;

    if (amount <= 0) {
        return next(new AppError('Le montant doit être positif', 400));
    }

    const result = await prisma.$transaction(async (tx) => {
        // Trouver l'expéditeur
        const senderWallet = await tx.wallet.findUnique({
            where: { userId },
            select: { id: true, balance: true }
        });

        if (!senderWallet || senderWallet.balance < amount) {
            throw new AppError('Solde insuffisant', 400);
        }

        // Trouver le destinataire
        const recipient = await tx.user.findUnique({
            where: { id: recipientId },
            include: { wallet: true }
        });

        if (!recipient) {
            throw new AppError('Destinataire non trouvé', 404);
        }

        // Créer le wallet du destinataire s'il n'existe pas
        let recipientWallet = recipient.wallet;
        if (!recipientWallet) {
            recipientWallet = await tx.wallet.create({
                data: {
                    userId: recipient.id,
                    balance: 0,
                    totalEarned: 0,
                    totalSpent: 0,
                    currency: 'XOF'
                }
            });
        }

        // Frais de transfert (exemple: 0.5%)
        const feeAmount = amount * 0.005;
        const netAmount = amount - feeAmount;

        // Créer les transactions
        const senderTransaction = await tx.transaction.create({
            data: {
                walletId: senderWallet.id,
                amount: -amount, // Négatif pour le débit
                type: TransactionType.TRANSFER,
                status: TransactionStatus.COMPLETED,
                description: `Transfert à ${recipientId}: ${description}`,
                netAmount: -amount,
                feeAmount: 0,
                metadata: { recipientId: recipient.id }
            }
        });

        const recipientTransaction = await tx.transaction.create({
            data: {
                walletId: recipientWallet.id,
                amount: netAmount, // Positif pour le crédit
                type: TransactionType.TRANSFER,
                status: TransactionStatus.COMPLETED,
                description: `Transfert de ${req.user.email}: ${description}`,
                netAmount: netAmount,
                feeAmount: 0,
                metadata: { senderId: userId }
            }
        });

        // Mettre à jour les soldes
        await tx.wallet.update({
            where: { id: senderWallet.id },
            data: {
                balance: { decrement: amount },
                totalSpent: { increment: amount }
            }
        });

        await tx.wallet.update({
            where: { id: recipientWallet.id },
            data: {
                balance: { increment: netAmount },
                totalEarned: { increment: netAmount }
            }
        });

        return { senderTransaction, recipientTransaction, netAmount, feeAmount, recipient };
    });

    res.json({
        success: true,
        message: 'Transfert effectué avec succès',
        data: {
            transactionId: result.senderTransaction.id,
            amount: amount,
            netAmount: result.netAmount,
            feeAmount: result.feeAmount,
            recipient: result.recipient
        }
    });
});

// 🔹 Gestion des méthodes de paiement
exports.getPayoutMethods = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    const wallet = await prisma.wallet.findUnique({
        where: { userId },
        include: {
            payoutMethods: {
                where: { isActive: true },
                orderBy: { isDefault: 'desc' }
            }
        }
    });

    if (!wallet) {
        return next(new AppError('Wallet non trouvé', 404));
    }

    res.json({
        success: true,
        data: {
            payoutMethods: wallet.payoutMethods
        }
    });
});

// 🔹 Ajoute de méthode de paiement
exports.addPayoutMethod = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { methodType, details } = req.body;

    const wallet = await prisma.wallet.findUnique({
        where: { userId }
    });

    if (!wallet) {
        return next(new AppError('Wallet non trouvé', 404));
    }

    const payoutMethod = await prisma.payoutMethod.create({
        data: {
            walletId: wallet.id,
            methodType,
            details,
            isDefault: false // La première méthode devient par défaut
        }
    });

    // Si c'est la première méthode, la définir comme défaut
    const methodsCount = await prisma.payoutMethod.count({
        where: { walletId: wallet.id }
    });

    if (methodsCount === 1) {
        await prisma.payoutMethod.update({
            where: { id: payoutMethod.id },
            data: { isDefault: true }
        });
    }

    res.json({
        success: true,
        message: 'Méthode de paiement ajoutée avec succès',
        data: { payoutMethod }
    });
});

exports.updatePayoutMethod = catchAsync(async (req, res, next) => { });

exports.removePayoutMethod = catchAsync(async (req, res, next) => { });

exports.verifyPayoutMethod = catchAsync(async (req, res, next) => { });


exports.adminGetTransactions = catchAsync(async (req, res, next) => { });

exports.adminUpdateTransactionStatus = catchAsync(async (req, res, next) => { });
