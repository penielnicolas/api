const webpush = require('web-push')
const { prisma } = require("../../../config/database");

// ─── Configuration VAPID (Web Push) ──────────────────────────
const vapidKeys = {
    publicKey: process.env.VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY
};

webpush.setVapidDetails(
    'mailto:contact@adscity.net',
    vapidKeys.publicKey,
    vapidKeys.privateKey
);

// ─── Templates de notifications par type ─────────────────────
// Centralise tous les textes — facile à traduire plus tard
const NOTIFICATION_TEMPLATES = {
    ESCROW_FUNDED: {
        buyer: (data) => ({
            title: 'Paiement sécurisé ✓',
            message: `${data.amount} bloqués. Le vendeur va préparer votre commande.`,
            url: `/transactions/${data.transactionId}`,
        }),
        seller: (data) => ({
            title: 'Nouvelle commande !',
            message: `${data.amount} sécurisés pour "${data.adTitle}". Préparez la livraison.`,
            url: `/transactions/${data.transactionId}`,
        }),
    },

    ESCROW_RELEASED: {
        buyer: (data) => ({
            title: 'Réception confirmée',
            message: `Merci ! Le vendeur a été payé. Pensez à laisser un avis.`,
            url: `/transactions/${data.transactionId}`,
        }),
        seller: (data) => ({
            title: 'Paiement reçu 💰',
            message: `${data.amount} envoyés sur votre ${data.provider}.`,
            url: `/transactions/${data.transactionId}`,
        }),
    },

    ESCROW_DISPUTED: {
        buyer: (data) => ({
            title: 'Litige enregistré',
            message: 'Notre équipe examine votre dossier sous 72h.',
            url: `/transactions/${data.transactionId}`,
        }),
        seller: (data) => ({
            title: 'Litige en cours',
            message: 'Un litige a été ouvert. Les fonds sont temporairement bloqués.',
            url: `/transactions/${data.transactionId}`,
        }),
    },

    ESCROW_REFUNDED: {
        buyer: (data) => ({
            title: 'Remboursement effectué',
            message: `${data.amount} remboursés sur votre ${data.provider}.`,
            url: `/transactions/${data.transactionId}`,
        }),
        seller: (data) => ({
            title: 'Litige tranché',
            message: `Le litige a été résolu en faveur de l'acheteur.`,
            url: `/transactions/${data.transactionId}`,
        }),
    },

    ESCROW_AUTO_RELEASED: {
        buyer: (data) => ({
            title: 'Paiement libéré automatiquement',
            message: `Le délai de 48h est écoulé. Le vendeur a été payé.`,
            url: `/transactions/${data.transactionId}`,
        }),
    },

    ESCROW_CANCELLED: {
        buyer: (data) => ({
            title: 'Paiement annulé',
            message: `Votre paiement pour "${data.adTitle}" a été annulé.`,
            url: `/ads/${data.adId}`,
        }),
    },

    AD_NEW_MESSAGE: {
        default: (data) => ({
            title: `${data.senderName} vous a écrit`,
            message: data.message,
            url: `${data.url}`,
        }),
    },

    AD_APPROVED: {
        default: (data) => ({
            title: `Modération d'annonces`,
            message: `Votre annonce "${data.adTitle}" a été approuvé`,
            url: `${data.url}`,
        }),
    },

    NEW_MESSAGE: {
        default: (data) => ({
            title: `${data.senderName} vous a écrit`,
            message: data.message,
            url: `${data.url}`,
        }),
    },

    AD_REPOSTED: {
        default: (data) => ({
            title: `${data.reposterName} a reposté votre annonce`,
            message: `"${data.adTitle}" est maintenant visible par ses abonnés.`,
            url: `/ads/${data.adId}`,
        }),
    },

    AD_LIKED: {
        default: (data) => ({
            title: `${data.reactorName} a aimé votre annonce`,
            message: `"${data.adTitle}" — ${data.reactionType === 'LOVE' ? '❤️ adore' : '👍 aime'}`,
            url: `${data.url}`,
        }),
    },

    AD_SHARED: {
        default: (data) => ({
            title: `${data.reactorName} a partagé votre annonce`,
            message: `"${data.adTitle}"`,
            url: `${data.url}`,
        }),
    },

    AD_SAVED: {
        default: (data) => ({
            title: `${data.reactorName} a sauvegardé votre annonce`,
            message: `"${data.adTitle}"`,
            url: `${data.url}`,
        }),
    },

    AD_COMMENTED: {
        default: (data) => ({
            title: `${data.reactorName} a commenté votre annonce`,
            message: `"${data.adTitle}"`,
            url: `${data.url}`,
        }),
    },

    SYSTEM_ALERT: {
        default: (data) => ({
            title: data.title,
            message: data.message,
            url: data.url ?? '/',
        }),
    },
}

class NotificationService {
    // ═════════════════════════════════════════════════════════════
    // 1. REGISTER TOKEN — Enregistrer un device
    // ═════════════════════════════════════════════════════════════
    /**
     * @param {string} userId
     * @param {string|Object} token  — FCM token string ou Web Push subscription object
     * @param {string} platform      — 'WEB' | 'ANDROID' | 'IOS'
     * @param {string} userAgent
     * */
    async register({ userId, token, platform = 'WEB', userAgent }) {
        // Web Push subscription est un objet — on le sérialise
        const tokenString = typeof token === 'object' ? JSON.stringify(token) : token

        await prisma.pushToken.upsert({
            where: { token: tokenString },
            update: {
                userId,
                platform,
                userAgent,
                isActive: true,
                lastUsedAt: new Date(),
            },
            create: {
                userId,
                token: tokenString,
                platform,
                userAgent,
                isActive: true,
            },
        })

        console.log(`[notif] Token enregistré — user: ${userId} platform: ${platform}`)
    };

    // ═════════════════════════════════════════════════════════════
    // 2. UNREGISTER TOKEN — Révoquer un token
    // ═════════════════════════════════════════════════════════════
    async unregister(token) {
        const tokenString = typeof token === 'object' ? JSON.stringify(token) : token
        await prisma.pushToken.updateMany({
            where: { token: tokenString },
            data: { isActive: false },
        })
    };

    // ═════════════════════════════════════════════════════════════
    // 3. SEND — Envoyer une notification à un utilisateur
    // ═════════════════════════════════════════════════════════════
    /**
     * @param {string}  userId
     * @param {string}  type              — NotificationType
     * @param {Object}  data              — données du template
     * @param {string}  role              — 'buyer' | 'seller' | 'default'
     * @param {string}  escrowTransactionId — optionnel, pour lier à une transaction
     */
    async send({ userId, type, data, role = 'default', escrowTransactionId }) {
        // 1. Résoudre le template
        const template = NOTIFICATION_TEMPLATES[type]
        if (!template) {
            console.warn(`[notif] Template inconnu : ${type}`)
            return
        }

        const resolver = template[role] ?? template['default']
        if (!resolver) {
            console.warn(`[notif] Pas de template pour type=${type} role=${role}`)
            return
        }

        const { title, message, url } = resolver(data)

        // 2. Persister la notification en base
        const notification = await prisma.notification.create({
            data: {
                userId,
                type,
                title,
                message,
                data: { ...data, url },
                escrowTransactionId: escrowTransactionId ?? null,
            },
        })

        // 3. Récupérer les tokens actifs de l'utilisateur
        const tokens = await prisma.pushToken.findMany({
            where: { userId, isActive: true },
        })

        if (tokens.length === 0) {
            // Pas de token — notification sauvegardée en base, sera lue à la prochaine connexion
            return notification
        }

        // 4. Envoyer sur tous les devices actifs
        const pushPayload = JSON.stringify({
            title,
            message,
            url,
            notificationId: notification.id,
            type,
            data,
        })

        const results = await Promise.allSettled(
            tokens.map(t => dispatchToDevice(t, pushPayload))
        )

        // 5. Désactiver les tokens expirés
        const expiredTokenIds = results
            .map((result, i) => result.status === 'rejected' && isTokenExpired(result.reason) ? tokens[i].id : null)
            .filter(Boolean)

        if (expiredTokenIds.length > 0) {
            await prisma.pushToken.updateMany({
                where: { id: { in: expiredTokenIds } },
                data: { isActive: false },
            })
            console.log(`[notif] ${expiredTokenIds.length} token(s) expirés désactivés`)
        }

        // 6. Marquer la notification comme envoyée
        const anySuccess = results.some(r => r.status === 'fulfilled')
        await prisma.notification.update({
            where: { id: notification.id },
            data: {
                sentAt: anySuccess ? new Date() : null,
                failedAt: anySuccess ? null : new Date(),
                failReason: anySuccess ? null : 'Tous les tokens ont échoué',
            },
        })

        return notification
    };

    // ═════════════════════════════════════════════════════════════
    // 4. SEND BULK — Envoyer à plusieurs utilisateurs
    // ═════════════════════════════════════════════════════════════
    /**
     * @param {Array<{ userId, role }>} recipients
     * @param {string}  type
     * @param {Object}  data
     * @param {string}  escrowTransactionId
     */
    async sendBulk({ recipients, type, data, escrowTransactionId }) {
        await Promise.allSettled(
            recipients.map(({ userId, role }) =>
                send({ userId, type, data, role, escrowTransactionId })
            )
        )
    };

    // ═════════════════════════════════════════════════════════════
    // 5. MARK AS READ
    // ═════════════════════════════════════════════════════════════
    async markAsRead({ notificationId, userId }) {
        await prisma.notification.updateMany({
            where: { id: notificationId, userId },
            data: { isRead: true },
        })
    }

    async markAllAsRead(userId) {
        await prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true },
        })
    };

    // ═════════════════════════════════════════════════════════════
    // 6. GET FOR USER — Historique des notifications
    // ═════════════════════════════════════════════════════════════
    async getForUser({ userId, page = 1, limit = 20, onlyUnread = false }) {
        const where = {
            userId,
            ...(onlyUnread ? { isRead: false } : {}),
        }

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.notification.count({ where: { userId, isRead: false } }),
        ])

        return { notifications, unreadCount }
    }
};

// ═════════════════════════════════════════════════════════════
// HELPERS INTERNES
// ═════════════════════════════════════════════════════════════

// Dispatch vers le bon provider selon la plateforme du token
async function dispatchToDevice(pushToken, payload) {
    if (pushToken.platform === 'WEB') {
        return dispatchWebPush(pushToken.token, payload)
    }
    return dispatchFCM(pushToken.token, payload)
}

// Web Push via VAPID
async function dispatchWebPush(subscriptionString, payload) {
    let subscription
    try {
        subscription = JSON.parse(subscriptionString)
    } catch {
        throw new Error('Subscription Web Push invalide')
    }

    await webpush.sendNotification(subscription, payload)
}

// FCM (Android + iOS)
async function dispatchFCM(fcmToken, payload) {
    const parsed = JSON.parse(payload)

    const response = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `key=${process.env.FCM_SERVER_KEY}`,
        },
        body: JSON.stringify({
            to: fcmToken,
            notification: {
                title: parsed.title,
                body: parsed.message,
                click_action: parsed.url,
            },
            data: {
                url: parsed.url,
                notificationId: parsed.notificationId,
                type: parsed.type,
            },
        }),
    })

    if (!response.ok) {
        const err = await response.text()
        throw new Error(`FCM error: ${err}`)
    }
}

// Détecter si l'erreur signifie que le token est expiré/invalide
function isTokenExpired(error) {
    const msg = error?.message ?? ''
    return (
        msg.includes('410') ||               // Web Push: subscription expirée
        msg.includes('InvalidRegistration') || // FCM: token invalide
        msg.includes('NotRegistered')         // FCM: app désinstallée
    )
}

module.exports = new NotificationService();