const { prisma } = require("../../../config/database");
const { hashPassword, comparePassword } = require("../../../utils/jwt");

class WalletService {
    async getWallet(userId) {
        const wallet = await prisma.userWallet.findUnique({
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
        let wallet = await prisma.userWallet.findUnique({
            where: { userId },
            select: { pinCode: true, balance: true }
        });

        // Si le wallet n'existe pas, créez-le
        if (!wallet) {
            wallet = await prisma.userWallet.create({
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
        await prisma.userWallet.update({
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
        const wallet = await prisma.userWallet.findUnique({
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
        const wallet = await prisma.userWallet.findUnique({ where: { userId } });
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
        const wallet = await prisma.userWallet.findUnique({ where: { userId } });
        if (!wallet) throw new Error("Wallet introuvable");

        if (wallet.balance < amount)
            throw new Error("Solde insuffisant");

        const newBalance = wallet.balance - amount;

        const transaction = await prisma.$transaction(async (tx) => {
            await tx.userWallet.update({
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
};

module.exports = new WalletService();