const cron = require('node-cron');
const { prisma } = require('../config/database');
const SystemLogger = require('../utils/sys-logger');

// 0 * * * * → exécution chaque heure pile.
// 0 0 * * * → chaque jour à minuit.
// */30 * * * * → toutes les 30 minutes.

exports.cleanupExpiredStatuses = async () => {
    cron.schedule('*/30 * * * *', async () => { // toutes les 30 mins

        try {
            console.log('🕒 [CRON] Lancement du nettoyage automatique des status expirées...');

            // Suppression soft (desactivation)
            const deleted = await prisma.status.updateMany({
                where: {
                    isActive: true,
                    expiresAt: {
                        lte: new Date()
                    }
                },
                data: {
                    isActive: false
                }
            });

            // 🔍 Ajout du log système
            await SystemLogger.info('CLEANUP_EXPIRED_STATUSES', `${deleted.count} status désactivés`);
        } catch (error) {
            console.error('Erreur lors du nettoyage des status :', error);

            // Log en cas d’erreur
            await SystemLogger.error('CLEANUP_EXPIRED_STATUSES', error.message);
        }
    });
};