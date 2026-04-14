const crypto = require('crypto');
const { verifyFedaPayWebhook } = require("../../../config/fedapay.provider");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const escrowService = require("../services/escrow.service");

const CINETPAY_SECRET = process.env.CINETPAY_SECRET;

class EscrowController {
    // ─── Webhook FedaPay ─────────────────────────────────────────
    webhookFedaPay = catchAsync(async (req, res, next) => {
        // 1. Vérifier la signature HMAC
        const signature = req.headers['x-fedapay-signature']
        const rawBody = req.body   // Buffer si express.raw()

        if (process.env.FEDAPAY_WEBHOOK_SECRET) {
            const isValid = verifyFedaPayWebhook(
                rawBody.toString(),
                signature
            )
            if (!isValid) {
                console.warn('[webhook:fedapay] Signature invalide — ignoré')
                return res.status(200).json({ received: true })  // 200 pour éviter les retries
            }
        }

        // 2. Parser le body (après vérification HMAC)
        let event
        try {
            event = JSON.parse(rawBody.toString())
        } catch {
            return res.status(200).json({ received: true })
        }

        console.log(`[webhook:fedapay] Événement reçu : ${event.name}`)

        // 3. Répondre immédiatement — traiter de manière asynchrone
        res.status(200).json({ received: true })

        // 4. Traiter selon le type d'événement
        setImmediate(async () => {
            try {
                await this.handleFedaPayEvent(event)
            } catch (err) {
                console.error('[webhook:fedapay] Erreur traitement:', err.message)
            }
        })
    });

    // ─── Handler par type d'événement ────────────────────────────
    async handleFedaPayEvent(event) {
        const { name, data } = event

        // Récupérer l'escrowTransactionId depuis custom_metadata
        const escrowTransactionId = data?.custom_metadata?.escrowTransactionId

        switch (name) {

            // Paiement approuvé → confirmer le funding escrow
            case 'transaction.approved':
                if (!escrowTransactionId) {
                    console.warn('[webhook:fedapay] transaction.approved sans escrowTransactionId')
                    return
                }
                await escrowService.confirmFunding({
                    transactionId: escrowTransactionId,
                    providerRef: String(data.id),
                    providerStatus: 'SUCCESS',
                })
                console.log(`[webhook:fedapay] Funding confirmé — escrow: ${escrowTransactionId}`)
                break

            // Paiement décliné → annuler la transaction escrow
            case 'transaction.declined':
            case 'transaction.canceled':
                if (escrowTransactionId) {
                    await prisma.adsEscrowTransaction.update({
                        where: { id: escrowTransactionId },
                        data: { status: 'CANCELLED', cancelledAt: new Date(), providerStatus: name },
                    }).catch(() => { })

                    // Notifier l'acheteur
                    const tx = await prisma.adsEscrowTransaction.findUnique({
                        where: { id: escrowTransactionId },
                        include: { ad: true },
                    }).catch(() => null)

                    if (tx) {
                        await notificationService.send({
                            userId: tx.buyerId,
                            type: 'ESCROW_CANCELLED',
                            role: 'buyer',
                            data: {
                                transactionId: escrowTransactionId,
                                adTitle: tx.ad?.details?.title,
                                adId: tx.adId,
                            },
                        }).catch(() => { })
                    }
                }
                console.log(`[webhook:fedapay] Transaction annulée — escrow: ${escrowTransactionId}`)
                break

            // Payout envoyé → log uniquement (release() a déjà mis à jour le statut)
            case 'payout.sent':
                console.log(`[webhook:fedapay] Payout envoyé — ref: ${data?.merchant_reference}`)
                break

            // Payout échoué → alerter le support
            case 'payout.failed':
                console.error('[webhook:fedapay] Payout FAILED:', data?.merchant_reference, data?.last_error)
                // TODO: alerter le support via Slack/email
                break

            default:
                console.log(`[webhook:fedapay] Événement non géré : ${name}`)
        }
    }

    initiate = catchAsync(async (req, res, next) => {
        const { adId, paymentMethod, phoneNumber, policy } = req.body
        console.log(req.body)
        const buyerId = req.user.id

        // Validation rapide
        if (!adId) return next(new AppError(400, 'adId requis'));
        if (!paymentMethod) return next(new AppError(400, 'paymentMethod requis'));
        if (!phoneNumber) return next(new AppError(400, 'phoneNumber requis'));
        if (!policy) return next(new AppError(400, 'policy requise'));

        // Validation format numéro CI
        const cleanPhone = phoneNumber.replace(/\s/g, '')
        if (!/^0[0-9]{9}$/.test(cleanPhone)) {
            return next(new AppError(400, 'Numéro de téléphone invalide (format CI attendu : 0XXXXXXXXX)'));
        }

        try {
            const transaction = await escrowService.initiate({
                adId,
                buyerId,
                paymentMethod,
                phoneNumber: cleanPhone,
                policy,
            })

            return res.status(201).json({
                success: true,
                transaction: {
                    id: transaction.id,
                    status: transaction.status,
                    amount: transaction.amount,
                    commissionAmount: transaction.commissionAmount,
                    sellerAmount: transaction.sellerAmount,
                    paymentProvider: transaction.paymentProvider,
                    confirmationDeadline: transaction.confirmationDeadline,
                },
            })
        } catch (err) {
            return next(err)
        }
    });

    // ─── Webhook générique (CinetPay, autres) ────────────────────
    // Conservé pour les opérateurs non-FedaPay (Orange Money, Wave via CinetPay)
    webhook = catchAsync(async (req, res) => {
        const signature = req.headers['x-cinetpay-signature'];
        const body = req.body;

        // Vérification HMAC (exemple)
        const hmac = crypto.createHmac('sha256', CINETPAY_SECRET);
        hmac.update(JSON.stringify(body));
        const computed = hmac.digest('hex');
        if (computed !== signature) {
            console.error('Signature invalide');
            return res.status(401).json({ received: false });
        }

        const { transaction_id, status, payment_method } = body;
        if (status === 'ACCEPTED' || status === 'SUCCESS') {
            await escrowService.confirmFunding({
                transactionId: transaction_id,
                providerRef: payment_method,
                providerStatus: status,
            });
        }
        res.status(200).json({ received: true });
    });

    release = catchAsync(async (req, res, next) => {
        const { id } = req.params
        const buyerId = req.user?.id

        try {
            const transaction = await escrowService.release({ transactionId: id, buyerId })
            return res.json({
                success: true,
                status: transaction.status,
                releasedAt: transaction.releasedAt,
                sellerAmount: transaction.sellerAmount,
            })
        } catch (err) {
            return next(err);
        }
    });

    // L'acheteur signale un problème.
    dispute = catchAsync(async (req, res, next) => {
        const { id } = req.params
        const { reason } = req.body
        const buyerId = req.user?.id

        if (!reason?.trim()) {
            return next(new AppError(400, 'Un motif est requis pour ouvrir un litige'));
        }

        try {
            const transaction = await escrowService.dispute({ transactionId: id, buyerId, reason })
            return res.json({
                success: true,
                status: transaction.status,
                disputedAt: transaction.disputedAt,
            })
        } catch (err) {
            return next(err);
        }
    });

    // Admin rembourse l'acheteur après résolution de litige.
    refund = catchAsync(async (req, res, next) => {
        const { id } = req.params
        const { notes } = req.body
        const adminId = req.user?.id

        try {
            const transaction = await escrowService.refund({ transactionId: id, adminId, notes })
            return res.json({
                success: true,
                status: transaction.status,
                refundedAt: transaction.refundedAt,
            })
        } catch (err) {
            return next(err);
        }
    });

    // Détail d'une transaction (acheteur ou vendeur concerné).
    getById = catchAsync(async (req, res, next) => {
        const { id } = req.params
        const userId = req.user?.id

        const transaction = await escrowService.getById(id, userId);
        return res.json({
            success: true,
            data: transaction,
        })
    });

    myTransactions = catchAsync(async (req, res, next) => {
        const userId = req.user?.id
        const { role = 'buyer', status, page = 1, limit = 20 } = req.query

        const result = await escrowService.myTransactions({ userId, role, status, page, limit });
        return res.json({
            transactions: result.transactions,
            pagination: result.pagination,
        })
    });
};

module.exports = new EscrowController();