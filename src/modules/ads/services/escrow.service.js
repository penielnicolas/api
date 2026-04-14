
const { prisma } = require("../../../config/database");
const cinetpayService = require("../services/paymentProvider.service");
const notificationsService = require("./notifications.service");

// ─── Délai de confirmation (en heures) ───────────────────────
// L'acheteur a 48h pour confirmer la réception.


// Passé ce délai, le paiement est libéré automatiquement au vendeur.
const CONFIRMATION_HOURS = 48

// ─── Mapping provider ID → enum Prisma ───────────────────────
const PROVIDER_MAP = {
    'orange-money': 'ORANGE_MONEY',
    'wave': 'WAVE',
    'mtn-momo': 'MTN_MOMO',
    'moov-money': 'MOOV_MONEY',
};

function formatFCFA(amount) {
    return new Intl.NumberFormat('fr-FR').format(Math.round(amount)) + ' FCFA'
};

class EscrowService {
    // ═════════════════════════════════════════════════════════════
    // 1. INITIATE — Créer la transaction escrow
    // ═════════════════════════════════════════════════════════════
    /**
     * Crée la transaction escrow en base et initie le débit Mobile Money.
     *
     * @param {Object} params
     * @param {string} params.adId           — ID de l'annonce
     * @param {string} params.buyerId        — ID de l'acheteur (depuis le JWT)
     * @param {string} params.paymentMethod  — ex: 'orange-money'
     * @param {string} params.phoneNumber    — numéro Mobile Money de l'acheteur
     * @param {Object} params.policy         — objet EscrowPolicy depuis escrowPolicy.js
     *
     * @returns {EscrowTransaction}
     */
    async initiate({ adId, buyerId, paymentMethod, phoneNumber, policy }) {
        // 1. Charger l'annonce
        const ad = await prisma.ad.findUnique({
            where: { id: adId },
            include: { user: { select: { id: true, firstName: true, lastName: true, emails: true, phones: true } } },
        });
        if (!ad) throw new Error('Annonce introuvable');
        if (ad.status !== 'ACTIVE') throw new Error('Cette annonce n\'est plus disponible');
        if (ad.userId === buyerId) throw new Error('Vous ne pouvez pas acheter votre propre annonce');

        // 2. Vérifier doublon
        const existing = await prisma.adsEscrowTransaction.findFirst({
            where: { adId, buyerId, status: { in: ['PENDING', 'FUNDED'] } },
        });
        if (existing) throw new Error('Une transaction est déjà en cours');

        // 3. Montants
        const amount = ad.details?.price;
        const commissionRate = policy.commissionRate;
        const commissionAmount = Math.round(amount * commissionRate);
        const sellerAmount = amount - commissionAmount;
        const confirmationDeadline = new Date();
        confirmationDeadline.setHours(confirmationDeadline.getHours() + CONFIRMATION_HOURS);
        const sellerPhone = ad.user.phones?.[0]?.number ?? null;

        // 4. Créer la transaction (PENDING)
        const transaction = await prisma.adsEscrowTransaction.create({
            data: {
                adId,
                buyerId,
                sellerId: ad.userId,
                amount: parseInt(amount),
                commissionRate,
                commissionAmount,
                sellerAmount,
                paymentProvider: PROVIDER_MAP[paymentMethod] ?? 'MTN_MOMO',
                buyerPhone: phoneNumber,
                sellerPhone,
                status: 'PENDING',
                splitPayment: policy.splitPayment ?? false,
                splitPhase: policy.splitPayment ? 'FIRST' : 'FULL',
                confirmationDeadline,
            },
        });

        // 5. Appeler le fournisseur de paiement (CinetPay)
        try {
            const buyer = await prisma.user.findUnique({
                where: { id: buyerId },
                select: { firstName: true, lastName: true, emails: true },
            });
            const fullPhone = `+225${phoneNumber.replace(/\s/g, '')}`;

            // Ici, utilisez votre vraie intégration CinetPay (pas callMobileMoneyProvider)
            const paymentResult = await cinetpayService.createPayment({
                amount: transaction.amount, // transaction existe maintenant
                currency: 'XOF',
                phoneNumber: fullPhone,
                customerName: `${buyer.firstName} ${buyer.lastName}`,
                customerEmail: buyer.emails?.[0]?.email ?? ' ',
                transactionId: transaction.id,
                description: `Achat: ${ad.details?.title}`,
            });

            // Mettre à jour la transaction avec la référence
            await prisma.adsEscrowTransaction.update({
                where: { id: transaction.id },
                data: { providerRef: paymentResult.token },
            });

            return { ...transaction, paymentUrl: paymentResult.paymentUrl };
        } catch (providerError) {
            // Annuler la transaction en cas d'échec
            await prisma.adsEscrowTransaction.update({
                where: { id: transaction.id },
                data: { status: 'CANCELLED', cancelledAt: new Date() },
            });
            throw new Error(`Échec du paiement : ${providerError.message}`);
        }
    }

    // ═════════════════════════════════════════════════════════════
    // CONFIRM FUNDING — Appelé depuis le webhook FedaPay
    // ═════════════════════════════════════════════════════════════
    async confirmFunding({ transactionId, providerRef, providerStatus }) {
        const transaction = await prisma.adsEscrowTransaction.findUnique({
            where: { id: transactionId },
            include: { ad: true, buyer: true, seller: true },
        })

        if (!transaction) throw new Error('NOT_FOUND', 'Transaction introuvable')
        if (transaction.status !== 'PENDING') {
            throw new Error('INVALID_STATUS', `Statut inattendu : ${transaction.status}`)
        }

        const updated = await prisma.adsEscrowTransaction.update({
            where: { id: transactionId },
            data: {
                status: 'FUNDED',
                fundedAt: new Date(),
                providerRef,
                providerStatus,
            },
        })

        // Notifications push (non bloquant)
        await Promise.allSettled([
            notificationsService.send({
                userId: transaction.buyerId,
                type: 'ESCROW_FUNDED',
                role: 'buyer',
                data: {
                    transactionId,
                    amount: formatFCFA(transaction.amount),
                    adTitle: transaction.ad.title ?? transaction.ad.details?.title,
                },
                escrowTransactionId: transactionId,
            }),
            notificationsService.send({
                userId: transaction.sellerId,
                type: 'ESCROW_FUNDED',
                role: 'seller',
                data: {
                    transactionId,
                    amount: formatFCFA(transaction.sellerAmount),
                    adTitle: transaction.ad.title ?? transaction.ad.details?.title,
                },
                escrowTransactionId: transactionId,
            }),
        ])

        return updated
    }

    // ═════════════════════════════════════════════════════════════
    // RELEASE — Acheteur confirme la réception
    // ═════════════════════════════════════════════════════════════
    async release({ transactionId, buyerId }) {
        const transaction = await prisma.adsEscrowTransaction.findUnique({
            where: { id: transactionId },
            include: { ad: true, seller: true },
        })

        if (!transaction) throw new Error('NOT_FOUND', 'Transaction introuvable')
        if (transaction.buyerId !== buyerId) throw new Error('UNAUTHORIZED', 'Non autorisé')
        if (transaction.status !== 'FUNDED') throw new Error('INVALID_STATUS', `Impossible de libérer depuis : ${transaction.status}`)

        // Virer le vendeur via FedaPay
        await callMobileMoneyPayout({
            provider: transaction.paymentProvider.toLowerCase().replace('_', '-'),
            phone: transaction.sellerPhone ?? transaction.seller.phones?.[0]?.number,
            amount: transaction.sellerAmount,
            reference: `RELEASE-${transaction.id}`,
            note: `Libération escrow — ${transaction.ad.details?.title}`,
            seller: {
                firstName: transaction.seller.firstName,
                lastName: transaction.seller.lastName,
                email: transaction.seller.email,
            },
        })

        const updated = await prisma.adsEscrowTransaction.update({
            where: { id: transactionId },
            data: { status: 'RELEASED', releasedAt: new Date() },
        })

        await Promise.allSettled([
            notificationsService.send({
                userId: transaction.buyerId,
                type: 'ESCROW_RELEASED',
                role: 'buyer',
                data: { transactionId },
                escrowTransactionId: transactionId,
            }),
            notificationsService.send({
                userId: transaction.sellerId,
                type: 'ESCROW_RELEASED',
                role: 'seller',
                data: {
                    transactionId,
                    amount: formatFCFA(transaction.sellerAmount),
                    provider: transaction.paymentProvider,
                },
                escrowTransactionId: transactionId,
            }),
        ])

        return updated
    };

    // ═════════════════════════════════════════════════════════════
    // 4. DISPUTE — Acheteur ouvre un litige
    // ═════════════════════════════════════════════════════════════
    /**
     * L'acheteur signale un problème. Les fonds restent bloqués.
     * FUNDED → DISPUTED
     *
     * @param {string} transactionId
     * @param {string} buyerId
     * @param {string} reason         — motif du litige
     */
    async dispute({ transactionId, buyerId, reason }) {
        const transaction = await prisma.adsEscrowTransaction.findUnique({
            where: { id: transactionId },
        });

        if (!transaction) throw new Error('NOT_FOUND', 'Transaction introuvable')
        if (transaction.buyerId !== buyerId) throw new Error('UNAUTHORIZED', 'Action non autorisée')
        if (transaction.status !== 'FUNDED') throw new Error('INVALID_STATUS', `Impossible d'ouvrir un litige depuis : ${transaction.status}`)

        if (!reason?.trim()) throw new ServiceError('MISSING_REASON', 'Un motif est requis pour ouvrir un litige')

        const updated = await prisma.adsEscrowTransaction.update({
            where: { id: transactionId },
            data: {
                status: 'DISPUTED',
                disputedAt: new Date(),
                disputeReason: reason.trim(),
            },
        })

        // Alerter l'équipe support (email / Slack / dashboard admin)
        await alertSupport({
            transactionId,
            buyerId,
            sellerId: transaction.sellerId,
            amount: transaction.amount,
            reason,
        })

        await Promise.allSettled([
            sendNotification(transaction.buyerId, {
                title: 'Litige ouvert',
                message: 'Votre litige a été enregistré. Notre équipe examinera votre dossier sous 72h.',
                type: 'ESCROW_DISPUTED',
                data: { transactionId },
            }),
            sendNotification(transaction.sellerId, {
                title: 'Litige en cours',
                message: 'Un litige a été ouvert sur cette transaction. Les fonds sont temporairement bloqués.',
                type: 'ESCROW_DISPUTED',
                data: { transactionId },
            }),
        ])

        return updated
    }

    // ═════════════════════════════════════════════════════════════
    // 5. REFUND — Admin résout le litige en faveur de l'acheteur
    // ═════════════════════════════════════════════════════════════
    /**
     * Remboursement de l'acheteur après résolution de litige.
     * DISPUTED → REFUNDED
     * Réservé aux admins.
     *
     * @param {string} transactionId
     * @param {string} adminId         — ID de l'admin qui tranche
     * @param {string} notes           — explication de la décision
     */
    async refund({ transactionId, adminId, notes }) {
        const transaction = await prisma.adsEscrowTransaction.findUnique({
            where: { id: transactionId },
            include: { ad: true },
        })

        if (!transaction) throw new Error('NOT_FOUND', 'Transaction introuvable')
        if (transaction.status !== 'DISPUTED') throw new Error('INVALID_STATUS', `Impossible de rembourser depuis : ${transaction.status}`)

        // Rembourser l'acheteur (montant total, commission incluse)
        await callMobileMoneyPayout({
            provider: transaction.paymentProvider,
            phone: transaction.buyerPhone,
            amount: transaction.amount,
            reference: `REFUND-${transaction.id}`,
            note: `Remboursement escrow — litige résolu`,
        })

        const updated = await prisma.adsEscrowTransaction.update({
            where: { id: transactionId },
            data: {
                status: 'REFUNDED',
                refundedAt: new Date(),
                disputeNotes: notes,
                disputeResolvedBy: adminId,
            },
        })

        await Promise.allSettled([
            sendNotification(transaction.buyerId, {
                title: 'Remboursement effectué',
                message: `${formatFCFA(transaction.amount)} ont été remboursés sur votre ${transaction.paymentProvider}.`,
                type: 'ESCROW_REFUNDED',
                data: { transactionId },
            }),
            sendNotification(transaction.sellerId, {
                title: 'Litige tranché',
                message: 'Le litige a été résolu en faveur de l\'acheteur. L\'annonce peut être republiée.',
                type: 'ESCROW_REFUNDED',
                data: { transactionId },
            }),
        ])

        return updated
    }

    // ═════════════════════════════════════════════════════════════
    // 6. AUTO-RELEASE — Job cron (toutes les heures)
    // ═════════════════════════════════════════════════════════════
    /**
     * Libère automatiquement les transactions dont le délai de
     * confirmation est dépassé.
     * À appeler via un job cron : 0 * * * * (toutes les heures)
     *
     * @returns {{ released: number, errors: number }}
     */
    async autoRelease() {
        const expired = await prisma.adsEscrowTransaction.findMany({
            where: {
                status: 'FUNDED',
                confirmationDeadline: { lte: new Date() },
            },
            include: { seller: true, ad: true },
        })

        let released = 0
        let errors = 0

        for (const transaction of expired) {
            try {
                await callMobileMoneyPayout({
                    provider: transaction.paymentProvider,
                    phone: transaction.sellerPhone ?? transaction.seller.phone,
                    amount: transaction.sellerAmount,
                    reference: `AUTO-RELEASE-${transaction.id}`,
                    note: `Auto-libération escrow — délai dépassé`,
                })

                await prisma.escrowTransaction.update({
                    where: { id: transaction.id },
                    data: { status: 'RELEASED', releasedAt: new Date() },
                })

                await sendNotification(transaction.buyerId, {
                    title: 'Paiement libéré automatiquement',
                    message: `Le délai de ${CONFIRMATION_HOURS}h est écoulé. Le vendeur a été payé automatiquement.`,
                    type: 'ESCROW_AUTO_RELEASED',
                    data: { transactionId: transaction.id },
                })

                released++
            } catch (err) {
                console.error(`[escrowService] autoRelease failed for ${transaction.id}:`, err)
                errors++
            }
        }

        console.log(`[escrowService] autoRelease: ${released} released, ${errors} errors`)
        return { released, errors }
    }

    async getById(id, userId) {
        const transaction = await prisma.adsEscrowTransaction.findUnique({
            where: { id },
            include: {
                ad: { select: { id: true, title: true, price: true } },
                buyer: { select: { id: true, name: true } },
                seller: { select: { id: true, name: true } },
            },
        });

        if (!transaction) throw new Error('Transaction introuvable')

        // Vérifier que l'utilisateur est bien acheteur ou vendeur
        if (transaction.buyerId !== userId && transaction.sellerId !== userId) {
            throw new Error('Accès refusé');
        }

        return transaction;
    };

    async myTransactions({ userId, role, status, page = 1, limit = 20 }) {
        const where = {
            ...(role === 'buyer' ? { buyerId: userId } : { sellerId: userId }),
            ...(status ? { status } : {}),
        }

        const [transactions, total] = await Promise.all([
            prisma.adsEscrowTransaction.findMany({
                where,
                include: {
                    ad: { select: { id: true, title: true, price: true } },
                },
                orderBy: { createdAt: 'desc' },
                skip: (Number(page) - 1) * Number(limit),
                take: Number(limit),
            }),
            prisma.adsEscrowTransaction.count({ where }),
        ]);

        return {
            transactions,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / Number(limit)),
            },
        }
    }
};

// ─── Stubs à remplacer par les vrais providers ───────────────

/**
 * Appelle l'API de l'opérateur Mobile Money pour débiter l'acheteur.
 * À remplacer par le vrai SDK : CinetPay, Kkiapay, PayDunya, etc.
 */
async function callMobileMoneyProvider({ provider, phone, amount, reference, description }) {
    // TODO: intégrer CinetPay / Kkiapay / PayDunya
    // Exemple CinetPay :
    // const response = await cinetpay.initPayment({ amount, phone, transactionId: reference, ... })
    console.log(`[MM] Débit ${amount} FCFA sur ${phone} via ${provider} — ref: ${reference}`)
    return { reference: `SIM-${Date.now()}`, status: 'PENDING' }
}

/**
 * Virement vers le vendeur ou remboursement vers l'acheteur.
 */
async function callMobileMoneyPayout({ provider, phone, amount, reference, note }) {
    // TODO: intégrer le virement sortant
    console.log(`[MM] Virement ${amount} FCFA vers ${phone} via ${provider} — ref: ${reference}`)
    return { reference: `OUT-${Date.now()}`, status: 'SUCCESS' }
}

/**
 * Envoie une notification push / SMS à un utilisateur.
 */
async function sendNotification(userId, { title, message, type, data }) {
    // TODO: intégrer FCM / OneSignal / Twilio
    console.log(`[NOTIF] → ${userId}: ${title}`)
}

/**
 * Alerte l'équipe support en cas de litige.
 */
async function alertSupport({ transactionId, buyerId, sellerId, amount, reason }) {
    // TODO: webhook Slack / email admin
    console.log(`[SUPPORT] Litige ${transactionId} — ${amount} FCFA — "${reason}"`)
}

module.exports = new EscrowService();