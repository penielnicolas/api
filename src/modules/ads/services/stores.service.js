const { prisma } = require("../../../config/database");
const uploadsService = require("../../uploads/uploads.service");

class StoresService {
    async getStores() {
        return await prisma.adsStore.findMany({
            where: { isActive: true },
            include: {
                categories: {
                    include: { category: true }
                }
            }
        })
    }

    async getStoreBySlug(slug) {
        const store = await prisma.adsStore.findUnique({
            where: { slug },
            include: {
                categories: { include: { category: true } },
                ads: {
                    where: { isActive: true },
                    include: {
                        images: { take: 1 },
                        category: { select: { id: true, name: true, slug: true } }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });

        if (!store) throw new Error("Boutique introuvable");

        return store;
    };

    async create({ userId, name, slug, description, categories, logo, banner }) {
        // Vérifier si l'utilisateur a déjà une boutique
        const existingStore = await prisma.adsStore.findUnique({
            where: { userId }
        });
        if (existingStore) {
            throw new Error('Vous avez déjà une boutique');
        }

        // Générer un slug unique si non fourni
        let finalSlug = slug;
        if (!finalSlug) {
            finalSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        }
        // Vérifier l'unicité du slug
        const slugExists = await prisma.adsStore.findUnique({ where: { slug: finalSlug } });
        if (slugExists) {
            throw new Error('Ce slug est déjà utilisé');
        }

        // Upload du logo (obligatoire)
        let logoUrl = null;
        if (logo) {
            const uploadResult = await uploadsService.uploadFile(logo, 'stores/logos');
            logoUrl = uploadResult.url;
        } else {
            throw new Error('Le logo est obligatoire');
        }

        // Upload de la bannière (optionnel)
        let bannerUrl = null;
        if (banner) {
            const uploadResult = await uploadsService.uploadFile(banner, 'stores/banners');
            bannerUrl = uploadResult.url;
        }

        // Créer la boutique avec les catégories
        // Créer la boutique et ses catégories dans une transaction
        const store = await prisma.$transaction(async (tx) => {
            const newStore = await tx.adsStore.create({
                data: {
                    userId,
                    name,
                    slug: finalSlug,
                    description,
                    logo: logoUrl,
                    banner: bannerUrl,
                    isActive: true,
                }
            });

            // Lier les catégories
            await tx.adsStoreCategory.createMany({
                data: categories.map(catId => ({
                    storeId: newStore.id,
                    categoryId: catId
                }))
            });

            return tx.adsStore.findUnique({
                where: { id: newStore.id },
                include: {
                    categories: {
                        include: { category: true }
                    }
                }
            });
        });

        return store;
    };

    async checkHasUserStore(userId) {
        const hasStore = await prisma.adsStore.findUnique({
            where: { userId }
        });

        return hasStore;
    };

    async getUserStore(userId) {
        return await prisma.adsStore.findUnique({
            where: { userId },
            include: {
                categories: {
                    include: { category: true }
                }
            }
        });
    };

    async follow(userId, storeId) {
        const existing = await prisma.adsStoreFollow.findUnique({
            where: { userId_storeId: { userId, storeId } }
        });
        if (existing) {
            // Déjà suivi : on supprime (unfollow)
            await prisma.adsStoreFollow.delete({
                where: { id: existing.id }
            });
            return { followed: false };
        } else {
            // Pas encore suivi : on crée
            await prisma.adsStoreFollow.create({
                data: { userId, storeId }
            });
            return { followed: true };
        }
    }

    async isFollowing(userId, storeId) {
        const follow = await prisma.adsStoreFollow.findUnique({
            where: { userId_storeId: { userId, storeId } }
        });
        return !!follow;
    }
};

module.exports = new StoresService();