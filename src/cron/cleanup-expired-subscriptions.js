const cron = require('node-cron');
const { prisma } = require('../config/database');
const SystemLogger = require('../utils/sys-logger');

// 0 * * * * → exécution chaque heure pile.
// 0 0 * * * → chaque jour à minuit.
// */30 * * * * → toutes les 30 minutes.

exports.cleanupExpiredSubscriptions = async () => {
    cron.schedule('0 0 * * *', async () => { // chaque jour à minuit

        try {
            console.log('🕒 [CRON] Lancement du nettoyage automatique des subscriptions expirées...');
            const oneMonthAgo = new Date();
            oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

            // Suppression 
            const deleted = await prisma.pushSubscription.deleteMany({
                where: {
                    OR: [
                        { isActive: false },
                        {
                            AND: [
                                { isActive: true },
                                { updatedAt: { lt: oneMonthAgo } }
                            ]
                        }
                    ]
                }
            });

            // 🔍 Ajout du log système
            await SystemLogger.info('CLEANUP_EXPIRED_SUBSCRIPTIONS', `${deleted.count} subscriptions supprimés`);
        } catch (error) {
            console.error('Erreur lors du nettoyage des subscriptions :', error);

            // Log en cas d’erreur
            await SystemLogger.error('CLEANUP_EXPIRED_SUBSCRIPTIONS', error.message);
        }
    });
};