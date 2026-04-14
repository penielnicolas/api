const { prisma } = require("../../../config/database");

class OnboardingService {
    async createDraft(userId, step, form) {
        try {
            const draft = await prisma.partnerOnboardingDraft.upsert({
                where: { userId },
                update: {
                    step,
                    payload: form,
                    status: 'DRAFT'
                },
                create: {
                    userId,
                    step,
                    payload: form,
                    status: 'DRAFT'
                }
            });

            return draft;
        } catch (error) {
            throw new Error('Impossible de créer ou mettre à jour le brouillon');
        }
    };

    async getDraft(userId) {
        try {
            return await prisma.partnerOnboardingDraft.findUnique({
                where: { userId }
            });
        } catch (error) {
            console.error('[PartnerOnboarding] getDraft error:', error);
            throw new Error('Impossible de récupérer le brouillon');
        }
    };

    async createVendor({ userId, store, kyc }) {
        // 🚫 Un seul user est vendor
        const existingVendor = await prisma.marketStore.findUnique({
            where: { ownerId: userId }
        });

        if (existingVendor) {
            throw new Error("Vendeur déjà existant");
        }

        // 🧱 Transaction atomique
        const vendor = await prisma.$transaction(async (tx) => {

            const storeCreated = await tx.marketStore.create({
                data: {
                    ownerId: userId,
                    name: store.name,
                    avatarPublicId: store.avatarPublicId,
                    sellerType: store.sellerType,
                    categories: store.categories,
                    description: store.description,
                    status: "PENDING" // 👈 recommandé
                }
            });

            await tx.vendorKyc.create({
                data: {
                    userId,
                    idDocumentPublicId: kyc.idDocumentPublicId,
                    selfieDocumentPublicId: kyc.selfieDocumentPublicId
                }
            });

            return storeCreated;
        });

        return vendor;
    };

};

module.exports = new OnboardingService();