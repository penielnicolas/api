const { prisma } = require("../../../config/database");

class PacksService {
    // Récupérer tous les packs actifs
    async getAllActivePacks() {
        return prisma.adsPack.findMany({
            where: { isActive: true },
            orderBy: { price: 'asc' }
        });
    };

    // Acheter un pack pour une annonce
    async purchasePack({ userId, adId, packId, paymentMethod }) {
        // Vérifier que l'annonce appartient à l'utilisateur
        const ad = await prisma.ad.findFirst({
            where: { id: adId, userId }
        });
        if (!ad) throw new Error('Annonce non trouvée ou non autorisée');

        // Vérifier que le pack existe et est actif
        const pack = await prisma.adsPack.findUnique({
            where: { id: packId, isActive: true }
        });
        if (!pack) throw new Error('Pack invalide');

        // Calculer la date d'expiration
        let expiresAt = null;
        if (pack.duration) {
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + pack.duration);
        }

        // Créer l'achat
        const purchase = await prisma.adsPackPurchase.create({
            data: {
                adId,
                packId,
                userId,
                expiresAt,
                status: 'ACTIVE',
                paymentId: `sim_${Date.now()}` // À remplacer par un vrai ID de paiement
            },
            include: {
                pack: true,
                ad: { include: { images: { take: 1 } } }
            }
        });

        // Optionnel : appliquer les effets du pack sur l'annonce
        // Par exemple, si c'est un pack photo, augmenter le quota de photos
        // Cela peut être stocké dans un champ JSON de l'annonce
        // await prisma.ad.update({
        //   where: { id: adId },
        //   data: { extraPhotos: { increment: 10 } }
        // });

        return purchase;
    }

    // Récupérer les packs actifs pour une annonce
    async getActivePacksForAd(adId) {
        const now = new Date();
        return prisma.adsPackPurchase.findMany({
            where: {
                adId,
                status: 'ACTIVE',
                OR: [
                    { expiresAt: null },
                    { expiresAt: { gt: now } }
                ]
            },
            include: { pack: true },
            orderBy: { purchaseDate: 'desc' }
        });
    }
};

module.exports = new PacksService();