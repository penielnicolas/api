const { sendNotificationToUser } = require('../modules/account/controllers/push.controller');

class NotificationService {
    // 🔔 Types de notifications automatiques
    static NOTIFICATION_TYPES = {
        NEW_MESSAGE: 'NEW_MESSAGE',
        POST_INTERACTION: 'POST_INTERACTION',
        NEW_OFFER: 'NEW_OFFER',
        POST_APPROVED: 'POST_APPROVED',
        POST_REJECTED: 'POST_REJECTED',
        POST_EXPIRING: 'POST_EXPIRING',
        NEW_FOLLOWER: 'NEW_FOLLOWER',
        PROMOTIONAL: 'PROMOTIONAL',
        SYSTEM_ALERT: 'SYSTEM_ALERT'
    };

    // 🎯 Configuration des templates de notification
    static NOTIFICATION_TEMPLATES = {
        [this.NOTIFICATION_TYPES.NEW_MESSAGE]: {
            title: (data) => `💬 Nouveau message de ${data.senderName}`,
            body: (data) => `${data.messagePreview || 'Vous avez un nouveau message'}`,
            icon: '/icons/message.png',
            actions: [
                { action: 'reply', title: '✏️ Répondre' },
                { action: 'dismiss', title: '❌ Ignorer' }
            ],
            data: (data) => ({
                url: `/messages/${data.conversationId}`,
                type: 'new_message',
                conversationId: data.conversationId,
                senderId: data.senderId
            })
        },

        [this.NOTIFICATION_TYPES.POST_INTERACTION]: {
            title: (data) => {
                const icons = {
                    'like': '❤️',
                    'love': '😍',
                    'comment': '💬',
                    'share': '🔄'
                };
                return `${icons[data.interactionType] || '🔔'} Nouvelle interaction`;
            },
            body: (data) => `${data.userName} a ${this.getInteractionText(data.interactionType)} votre annonce "${data.postTitle}"`,
            icon: '/icons/interaction.png',
            image: (data) => data.postImage,
            actions: [
                { action: 'view', title: '👀 Voir' },
                { action: 'dismiss', title: '❌ Ignorer' }
            ],
            data: (data) => ({
                url: `/posts/${data.postId}`,
                type: 'post_interaction',
                postId: data.postId,
                interactionType: data.interactionType
            })
        },

        [this.NOTIFICATION_TYPES.NEW_OFFER]: {
            title: () => `💰 Nouvelle offre reçue`,
            body: (data) => `${data.buyerName} vous propose ${data.amount} pour "${data.postTitle}"`,
            icon: '/icons/offer.png',
            actions: [
                { action: 'respond', title: '💬 Répondre' },
                { action: 'view', title: '👀 Voir l\'offre' }
            ],
            data: (data) => ({
                url: `/offers/${data.offerId}`,
                type: 'new_offer',
                offerId: data.offerId,
                postId: data.postId
            })
        },

        [this.NOTIFICATION_TYPES.POST_EXPIRING]: {
            title: () => `⏰ Annonce bientôt expirée`,
            body: (data) => `Votre annonce "${data.postTitle}" expire dans ${data.daysLeft} jour(s)`,
            icon: '/icons/alert.png',
            requireInteraction: true,
            actions: [
                { action: 'renew', title: '🔄 Renouveler' },
                { action: 'view', title: '👀 Voir' }
            ],
            data: (data) => ({
                url: `/manage-ads/${data.postId}`,
                type: 'post_expiring',
                postId: data.postId
            })
        }
    };

    // 🚀 Méthode principale pour envoyer des notifications automatiques
    static async sendAutomaticNotification(userId, type, data) {
        try {
            console.log(`🔔 Envoi notification automatique: ${type} à l'utilisateur ${userId}`);

            const template = this.NOTIFICATION_TEMPLATES[type];
            if (!template) {
                throw new Error(`Template de notification non trouvé: ${type}`);
            }

            const payload = {
                title: typeof template.title === 'function' ? template.title(data) : template.title,
                body: typeof template.body === 'function' ? template.body(data) : template.body,
                icon: template.icon,
                badge: '/icons/badge-72x72.png',
                image: typeof template.image === 'function' ? template.image(data) : template.image,
                data: typeof template.data === 'function' ? template.data(data) : template.data,
                actions: template.actions,
                requireInteraction: template.requireInteraction || false,
                tag: template.tag || type // Pour grouper les notifications similaires
            };

            // Envoyer la notification
            const results = await sendNotificationToUser(userId, payload);

            // Logger l'action
            // await this.logNotification(userId, type, data, results);

            return results;

        } catch (error) {
            console.error(`❌ Erreur envoi notification automatique ${type}:`, error);
            throw error;
        }
    }

    // 📝 Logger les notifications envoyées
    // static async logNotification(userId, type, data, results) {
    //     try {
    //         await prisma.notificationLog.create({
    //             data: {
    //                 userId,
    //                 type,
    //                 data: data || {},
    //                 results: {
    //                     total: results.length,
    //                     successful: results.filter(r => r.status === 'fulfilled').length,
    //                     failed: results.filter(r => r.status === 'rejected').length
    //                 },
    //                 sentAt: new Date()
    //             }
    //         });
    //     } catch (error) {
    //         console.error('❌ Erreur log notification:', error);
    //     }
    // }

    // 🔍 Vérifier les templates disponibles
    static getAvailableTemplates() {
        return Object.keys(this.NOTIFICATION_TEMPLATES);
    }

    // 🆘 Helper pour le texte des interactions
    static getInteractionText(interactionType) {
        const texts = {
            'like': 'aimé',
            'love': 'adoré',
            'comment': 'commenté',
            'share': 'partagé',
            'view': 'consulté'
        };
        return texts[interactionType] || 'interagi avec';
    }
}

module.exports = NotificationService;