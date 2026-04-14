const { prisma } = require("../../../config/database");
const { hashPassword, comparePassword } = require("../../../utils/jwt");

class WalletService {
    async getWallet(userId) {
        const wallet = await prisma.wallet.findUnique({
            where: {
                userId: userId,
                isActive: true,
            },
            select: {
                balance: true,
                pinCode: true,
                transactions: true,
                payoutMethods: true,
            }
        });

        if (!wallet) return null;

        return {
            balance: wallet.balance,
            transactions: wallet.transactions,
            payoutMethods: wallet.payoutMethods,
            pinConfigured: !!wallet.pinCode
        };
    };

    async setupPin(userId, pinCode) {
        // D'abord, vérifiez si l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            throw new Error("Utilisateur introuvable");
        }

        // Ensuite, vérifiez s'il a déjà un wallet
        let wallet = await prisma.wallet.findUnique({
            where: { userId },
            select: { pinCode: true, balance: true }
        });

        // Si le wallet n'existe pas, créez-le
        if (!wallet) {
            wallet = await prisma.wallet.create({
                data: {
                    userId: userId,
                    balance: 0.00, // Solde initial à 0
                    // Ne pas mettre le PIN ici, on le mettra après le hash
                    createdAt: new Date(),
                }
            });
        }

        // Vérifiez si le PIN est déjà configuré
        if (wallet.pinCode) {
            throw new Error("PIN déjà configuré");
        }

        // Hash le PIN
        const hashedPin = await hashPassword(pinCode);

        // Mettez à jour le wallet avec le PIN hashé
        await prisma.wallet.update({
            where: { userId: userId },
            data: { pinCode: hashedPin, currency: 'XOF', updatedAt: new Date() }
        });

        return {
            success: true,
            wallet: wallet,
            pinConfigured: !wallet.id // Indique si le wallet a été créé
        };
    };

    async verifyPin(userId, pinCode) {
        const wallet = await prisma.wallet.findUnique({
            where: { userId: userId },
            select: { pinCode: true }
        });

        if (!wallet || !wallet.pinCode) {
            throw new Error('PIN non configuré');
        }

        const isValid = await comparePassword(pinCode, wallet.pinCode);

        if (!isValid) {
            throw new Error('Code PIN incorrect');
        }

        return true;
    };

    // -----------------------------------------------------
    // DÉPÔT D'ARGENT (Mobile Money / CinetPay)
    // -----------------------------------------------------
    async deposit(userId, { amount, externalId, metadata }) {
        const wallet = await prisma.wallet.findUnique({ where: { userId } });
        if (!wallet) throw new Error("Wallet introuvable");

        const newBalance = wallet.balance + amount;

        const transaction = await prisma.transaction.create({
            data: {
                walletId: wallet.id,
                amount,
                netAmount: amount,
                type: "DEPOSIT",
                status: "PENDING",
                externalId,
                metadata,
                runningBalance: newBalance,
            },
        });

        return transaction;
    };

    // -----------------------------------------------------
    // RETRAIT D'ARGENT
    // -----------------------------------------------------
    async withdraw(userId, { amount }) {
        const wallet = await prisma.wallet.findUnique({ where: { userId } });
        if (!wallet) throw new Error("Wallet introuvable");

        if (wallet.balance < amount)
            throw new Error("Solde insuffisant");

        const newBalance = wallet.balance - amount;

        const transaction = await prisma.$transaction(async (tx) => {
            await tx.wallet.update({
                where: { id: wallet.id },
                data: { balance: newBalance },
            });

            return tx.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount,
                    feeAmount: 0,
                    netAmount: amount,
                    type: "WITHDRAWAL",
                    status: "PENDING",
                    runningBalance: newBalance,
                },
            });
        });

        return transaction;
    };

    // -----------------------------------------------------
    // BLOQUER DE L'ARGENT POUR ESCROW
    // -----------------------------------------------------
    async escrowBlock(userId, { amount, reference }) {
        const wallet = await prisma.wallet.findUnique({ where: { userId } });

        if (wallet.balance < amount)
            throw new Error("Solde insuffisant pour bloquer");

        const updated = await prisma.$transaction(async (tx) => {
            await tx.wallet.update({
                where: { id: wallet.id },
                data: {
                    balance: wallet.balance - amount,
                    blockedBalance: wallet.blockedBalance + amount,
                },
            });

            return tx.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount,
                    type: "ESCROW_BLOCK",
                    status: "COMPLETED",
                    reference,
                    runningBalance: wallet.balance - amount,
                },
            });
        });

        return updated;
    };

    // -----------------------------------------------------
    // LIBÉRER LES FONDS APRÈS TRANSACTION
    // -----------------------------------------------------
    async escrowRelease(userId, { amount, reference, receiverId }) {
        const senderWallet = await prisma.wallet.findUnique({ where: { userId } });
        if (senderWallet.blockedBalance < amount)
            throw new Error("Montant bloqué insuffisant");

        const receiverWallet = await prisma.wallet.findUnique({
            where: { userId: receiverId },
        });

        return prisma.$transaction(async (tx) => {
            // Débloquer côté vendeur
            await tx.wallet.update({
                where: { id: senderWallet.id },
                data: {
                    blockedBalance: senderWallet.blockedBalance - amount,
                },
            });

            // Crediter côté vendeur
            const newReceiverBalance = receiverWallet.balance + amount;

            await tx.wallet.update({
                where: { id: receiverWallet.id },
                data: { balance: newReceiverBalance },
            });

            // Créer transactions des deux côtés
            await tx.transaction.create({
                data: {
                    walletId: senderWallet.id,
                    amount,
                    type: "ESCROW_RELEASE",
                    status: "COMPLETED",
                    reference,
                },
            });

            return tx.transaction.create({
                data: {
                    walletId: receiverWallet.id,
                    amount,
                    type: "DEPOSIT",
                    status: "COMPLETED",
                    reference,
                },
            });
        })
    };

    // -----------------------------------------------------
    // REMBOURSEMENT (ESCROW → CLIENT)
    // -----------------------------------------------------
    async escrowRefund(userId, { amount, reference }) {
        const wallet = await prisma.wallet.findUnique({ where: { userId } });

        if (wallet.blockedBalance < amount)
            throw new Error("Impossible, montant supérieur au blocage");

        const updated = await prisma.$transaction(async (tx) => {
            await tx.wallet.update({
                where: { id: wallet.id },
                data: {
                    blockedBalance: wallet.blockedBalance - amount,
                    balance: wallet.balance + amount,
                },
            });

            return tx.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount,
                    type: "ESCROW_REFUND",
                    status: "COMPLETED",
                    reference,
                },
            });
        });

        return updated;
    };

    // -----------------------------------------------------
    // ACHAT D'UN FORFAIT / OPTION PREMIUM
    // -----------------------------------------------------
    async payPlan(userId, { amount, planId }) {
        const wallet = await prisma.wallet.findUnique({ where: { userId } });

        if (wallet.balance < amount)
            throw new Error("Solde insuffisant pour acheter un forfait");

        const newBalance = wallet.balance - amount;

        return prisma.$transaction(async (tx) => {
            await tx.wallet.update({
                where: { id: wallet.id },
                data: { balance: newBalance },
            });

            return tx.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount,
                    feeAmount: 0,
                    netAmount: amount,
                    type: "PURCHASE_PLAN",
                    status: "COMPLETED",
                    reference: planId,
                    runningBalance: newBalance,
                },
            });
        });
    };
};

module.exports = new WalletService();