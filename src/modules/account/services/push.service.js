const webpush = require('web-push');
const { prisma } = require("../../../config/database");

const vapidKeys = {
    publicKey: process.env.VAPID_PUBLIC_KEY,
    privateKey: process.env.VAPID_PRIVATE_KEY
};

webpush.setVapidDetails(
    'mailto:contact@adscity.net',
    vapidKeys.publicKey,
    vapidKeys.privateKey
);

class PushService {
    async subscribe(userId, subscription, req) {
        // Vérifier la combinaison utilisateur + endpoint
        const existingSubscription = await prisma.pushSubscription.findFirst({
            where: {
                userId: userId,
                endpoint: subscription.endpoint,
                isActive: true
            }
        });

        if (existingSubscription) {
            // Mettre à jour les clés (peuvent changer)
            const updatedSubscription = await prisma.pushSubscription.update({
                where: { id: existingSubscription.id },
                data: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth,
                    expirationTime: subscription.expirationTime,
                    userAgent: req.headers['user-agent'],
                    updatedAt: new Date()
                }
            });

            console.log(`🔄 Subscription mise à jour (même endpoint)`);
            return {
                id: updatedSubscription.id,
                endpoint: updatedSubscription.endpoint
            };
        }

        // Désactiver toutes les autres subscriptions de cet utilisateur
        await prisma.pushSubscription.updateMany({
            where: {
                userId: userId,
                isActive: true
            },
            data: {
                isActive: false,
                updatedAt: new Date()
            }
        });

        // Créer la nouvelle subscription
        const pushSubscription = await prisma.pushSubscription.create({
            data: {
                endpoint: subscription.endpoint,
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
                expirationTime: subscription.expirationTime,
                userId: userId,
                userAgent: req.headers['user-agent'],
                isActive: true
            }
        });

        console.log(`✅ Nouvelle subscription pour ${userId} (anciennes désactivées)`);
        return {
            id: pushSubscription.id,
            endpoint: pushSubscription.endpoint
        };
    }

    async notify(senderId, payload) {
        const { userId, title, body, url, image } = payload;

        // Récupérer les subscriptions actives de l'utilisateur
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: userId,
                isActive: true
            }
        });

        if (subscriptions.length === 0) {
            throw new Error(`❌ Aucune subscription active pour l'utilisateur ${userId}`)
        }

        const notificationPayload = JSON.stringify({
            title,
            body,
            url,
            icon: image || "/favicon.png",
            data: {
                url: url || `${process.env.FRONTEND_URL}`,
                senderId: senderId,
                timestamp: new Date().toISOString()
            },
            actions: [
                {
                    action: 'open',
                    title: '👀 Voir'
                },
                {
                    action: 'dismiss',
                    title: '❌ Fermer'
                }
            ]
        });

        const results = await Promise.allSettled(
            subscriptions.map(subscription => {
                const pushSubscription = {
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: subscription.p256dh,
                        auth: subscription.auth
                    }
                };

                return webpush.sendNotification(
                    pushSubscription,
                    notificationPayload
                );
            })
        );

        // Analyser les résultats
        const successful = results.filter(result => result.status === 'fulfilled').length;
        const failed = results.filter(result => result.status === 'rejected').length;

        console.log(`📤 Notifications envoyées: ${successful} réussies, ${failed} échecs`);

        // Désactiver les subscriptions qui ont échoué
        if (failed > 0) {
            const failedSubscriptions = subscriptions.filter((_, index) =>
                results[index].status === 'rejected'
            );

            await prisma.pushSubscription.updateMany({
                where: {
                    id: { in: failedSubscriptions.map(sub => sub.id) }
                },
                data: {
                    isActive: false,
                    updatedAt: new Date()
                }
            });

            console.log(`🗑️ ${failedSubscriptions.length} subscriptions désactivées`);
        }


        console.log(`✅ Notifications envoyées à l'utilisateur ${userId} par ${senderId}`);
        return { success: true, message: "Notifications envoyées !", results };
    }

    async verify(userId, subscription) {
        const subscriptions = await prisma.pushSubscription.findMany({
            where: {
                userId: userId,
                isActive: true,
                endpoint: subscription?.endpoint
            }
        });
        return subscriptions.length > 0;
    }
}

module.exports = new PushService();