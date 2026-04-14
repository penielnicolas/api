const { prisma } = require("../../../config/database");

class PartnerMarketService {
    async getMyStoreCategories(userId) {
        const store = await prisma.marketStore.findUnique({
            where: { ownerId: userId },
            select: { categories: true }
        });

        if (!store) {
            return {
                success: false,
                message: "Boutique introuvable"
            }
        }

        const categories = await prisma.marketCategory.findMany({
            where: {
                slug: { in: store.categories },
                isActive: true,
                // isFinal: true
            },
            orderBy: { order: 'asc' },
            select: {
                id: true,
                name: true,
                slug: true,
                description: true,
                image: true,
                parentId: true,
                level: true
            }
        });

        return { success: true, categories };
    }
};
module.exports = new PartnerMarketService();