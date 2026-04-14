const { prisma } = require("../../../config/database"); // adapte chemin

class PaymentService {
    /**
     * Traitement du webhook CinetPay
     * payload: parsed JSON body
     * rawBody: Buffer (raw string) — only if needed for logs
     */
    async processCinetPayWebhook(payload, rawBody) {
        // idempotence : chercher transaction via externalId/transaction_id/reference
        const externalId = payload.transaction_id || payload.tx_id || payload.external_id;
        const status = (payload.status || payload.payment_status || "").toLowerCase();

        const trx = await prisma.transaction.findFirst({
            where: {
                OR: [
                    { externalId },
                    { reference: externalId },
                ]
            }
        });

        if (!trx) {
            console.warn("Webhook CinetPay: transaction not found", externalId);
            // Optionnel : log systemLog
            await prisma.systemLog.create({
                data: { action: "WEBHOOK_UNKNOWN_TRX", details: `CinetPay: ${externalId}`, createdAt: new Date() }
            });
            return;
        }

        if (trx.status === "COMPLETED") return; // idempotent

        if (status === "accepted" || status === "success" || status === "completed") {
            // Update transaction
            await prisma.transaction.update({
                where: { id: trx.id },
                data: { status: "COMPLETED", processedAt: new Date() }
            });

            // Credit wallet (netAmount)
            await prisma.wallet.update({
                where: { id: trx.walletId },
                data: {
                    balance: { increment: trx.netAmount },
                    totalEarned: { increment: trx.netAmount }
                }
            });
        } else {
            await prisma.transaction.update({
                where: { id: trx.id },
                data: { status: "FAILED", processedAt: new Date() }
            });
        }

        // Log webhook
        await prisma.systemLog.create({
            data: {
                action: "WEBHOOK_CINETPAY_PROCESSED",
                details: `trx:${trx.id} status:${status}`,
                createdAt: new Date()
            }
        });
    }

    /**
     * Traitement Mobile Money (MTN / Orange / Moov)
     * operator: string
     * data: parsed body
     */
    async processMobileMoneyWebhook(operator, data) {
        const externalId = data.transaction_id || data.tx_id || data.requestId || data.externalId || data.reference;
        const status = (data.status || data.transaction_status || "").toLowerCase();

        const trx = await prisma.transaction.findFirst({
            where: {
                OR: [
                    { externalId },
                    { reference: externalId },
                ]
            }
        });

        if (!trx) {
            console.warn(`${operator} webhook: trx not found`, externalId);
            await prisma.systemLog.create({
                data: { action: "WEBHOOK_UNKNOWN_TRX", details: `${operator}:${externalId}`, createdAt: new Date() }
            });
            return;
        }

        if (trx.status === "COMPLETED") return;

        if (status === "success" || status === "completed" || status === "accepted") {
            await prisma.transaction.update({
                where: { id: trx.id },
                data: { status: "COMPLETED", processedAt: new Date() }
            });

            await prisma.wallet.update({
                where: { id: trx.walletId },
                data: {
                    balance: { increment: trx.netAmount },
                    totalEarned: { increment: trx.netAmount }
                }
            });
        } else {
            await prisma.transaction.update({
                where: { id: trx.id },
                data: { status: "FAILED", processedAt: new Date() }
            });
        }

        await prisma.systemLog.create({
            data: {
                action: `WEBHOOK_${operator.toUpperCase()}_PROCESSED`,
                details: `trx:${trx.id} status:${status}`,
                createdAt: new Date()
            }
        });
    }
};

module.exports = new PaymentService();
