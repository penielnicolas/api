// fedapay.provider.js
// ─────────────────────────────────────────────────────────────
// Remplace les stubs callMobileMoneyProvider() et callMobileMoneyPayout()
// dans escrowService.js.
//
// Installation : npm install fedapay
//
// Variables d'environnement requises :
//   FEDAPAY_SECRET_KEY   — clé secrète FedaPay (sk_live_... ou sk_sandbox_...)
//   FEDAPAY_ENV          — 'live' ou 'sandbox'
//   APP_BASE_URL         — ex: https://tama.ci (pour le callback_url)

const { FedaPay, Transaction, Payout } = require('fedapay')

// ─── Initialisation ───────────────────────────────────────────
FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY)
FedaPay.setEnvironment(process.env.FEDAPAY_ENV ?? 'sandbox')

// ─── Mapping provider → opérateur FedaPay ────────────────────
// FedaPay identifie les opérateurs via le préfixe du numéro
// On garde le mapping pour les logs et les stats internes
const PROVIDER_LABELS = {
    'mtn-momo': 'MTN Mobile Money',
    'moov-money': 'Moov Money',
    'orange-money': 'Orange Money',   // via CinetPay, pas FedaPay
    'wave': 'Wave',           // via CinetPay, pas FedaPay
}

// ─── Opérateurs supportés par FedaPay CI ─────────────────────
const FEDAPAY_PROVIDERS = ['mtn-momo', 'moov-money']

// ═════════════════════════════════════════════════════════════
// COLLECTION — Débiter l'acheteur
// ═════════════════════════════════════════════════════════════
/**
 * Crée une transaction FedaPay et retourne le token de paiement.
 * Le token est utilisé par le frontend pour déclencher le débit
 * Mobile Money sur le téléphone de l'acheteur.
 *
 * @param {Object} params
 * @param {string} params.provider          — ex: 'mtn-momo'
 * @param {string} params.phone             — '0701234567'
 * @param {number} params.amount            — en FCFA (entier)
 * @param {string} params.reference         — ID de ta transaction escrow
 * @param {string} params.description
 * @param {Object} params.customer          — { firstName, lastName, email }
 *
 * @returns {{ reference, token, status }}
 */
async function callMobileMoneyProvider({
    provider,
    phone,
    amount,
    reference,
    description,
    customer = {},
}) {
    if (!FEDAPAY_PROVIDERS.includes(provider)) {
        throw new Error(
            `FedaPay ne supporte pas ${provider}. Utilise CinetPay pour Orange Money et Wave.`
        )
    }

    // Formater le numéro CI : '0701234567' → '701234567' (sans le 0 initial)
    const formattedPhone = phone.startsWith('0') ? phone.slice(1) : phone

    const transaction = await Transaction.create({
        description,
        amount,
        currency: { iso: 'XOF' },
        callback_url: `${process.env.APP_BASE_URL}/v1/ads/escrow/webhook/fedapay`,

        customer: {
            firstname: customer.firstName ?? 'Client',
            lastname: customer.lastName ?? 'Tama',
            email: customer.email ?? `escrow+${reference}@tama.ci`,
            phone_number: {
                number: formattedPhone,
                country: 'CI',           // Côte d'Ivoire
            },
        },

        // ← Clé pour retrouver la transaction dans le webhook
        custom_metadata: {
            escrowTransactionId: reference,
            provider,
        },
    })

    // Générer le token — déclenche le push USSD sur le téléphone
    const token = await transaction.generateToken()

    console.log(`[FedaPay] Transaction créée — id: ${transaction.id} ref: ${reference}`)

    return {
        reference: String(transaction.id),  // ID FedaPay comme référence opérateur
        token: token.token,             // Token à renvoyer au frontend si besoin
        status: 'PENDING',
    }
}

// ═════════════════════════════════════════════════════════════
// PAYOUT — Virer le vendeur
// ═════════════════════════════════════════════════════════════
/**
 * Crée et démarre immédiatement un payout FedaPay vers le vendeur.
 *
 * @param {Object} params
 * @param {string} params.provider          — ex: 'mtn-momo'
 * @param {string} params.phone             — numéro du vendeur
 * @param {number} params.amount            — montant à virer (sellerAmount)
 * @param {string} params.reference         — 'RELEASE-{escrowTransactionId}'
 * @param {string} params.note
 * @param {Object} params.seller            — { firstName, lastName, email }
 *
 * @returns {{ reference, status }}
 */
async function callMobileMoneyPayout({
    provider,
    phone,
    amount,
    reference,
    note,
    seller = {},
}) {
    if (!FEDAPAY_PROVIDERS.includes(provider)) {
        throw new Error(
            `FedaPay ne supporte pas ${provider}. Utilise CinetPay pour Orange Money et Wave.`
        )
    }

    const formattedPhone = phone.startsWith('0') ? phone.slice(1) : phone

    // 1. Créer le payout
    const payout = await Payout.create({
        amount,
        currency: { iso: 'XOF' },
        description: note ?? 'Libération escrow Tama.ci',

        customer: {
            firstname: seller.firstName ?? 'Vendeur',
            lastname: seller.lastName ?? 'Tama',
            email: seller.email ?? `payout+${reference}@tama.ci`,
            phone_number: {
                number: formattedPhone,
                country: 'CI',
            },
        },

        // Référence interne pour la traçabilité
        merchant_reference: reference,
    })

    // 2. Démarrer immédiatement le virement
    await Payout.sendNow([{ id: payout.id }])

    console.log(`[FedaPay] Payout démarré — id: ${payout.id} ref: ${reference}`)

    return {
        reference: String(payout.id),
        status: 'SUCCESS',
    }
}

// ─── Vérification signature webhook FedaPay ──────────────────
/**
 * FedaPay signe ses webhooks avec un header X-FEDAPAY-SIGNATURE.
 * À utiliser dans le controller webhook pour valider l'origine.
 *
 * @param {string} payload  — req.body brut (string)
 * @param {string} signature — req.headers['x-fedapay-signature']
 * @returns {boolean}
 */
function verifyFedaPayWebhook(payload, signature) {
    if (!signature || !process.env.FEDAPAY_WEBHOOK_SECRET) return false

    const crypto = require('crypto')
    const expected = crypto
        .createHmac('sha256', process.env.FEDAPAY_WEBHOOK_SECRET)
        .update(payload)
        .digest('hex')

    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expected)
    )
}

module.exports = {
    callMobileMoneyProvider,
    callMobileMoneyPayout,
    verifyFedaPayWebhook,
    FEDAPAY_PROVIDERS,
}