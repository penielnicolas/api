const { prisma } = require("../../../config/database");

class PerformerService {
    async getOrCreateDraft(userId) {
        return await prisma.servicesPerformer.upsert({
            where: { userId },
            update: {},
            create: {
                userId,
                status: "DRAFT",
                identity: {},
                services: {},
                profile: {}
            }
        });
    };

    async updateStep(userId, step, payload) {
        const fieldMap = {
            identity: "identity",
            services: "services",
            profile: "profile"
        };

        const field = fieldMap[step];
        if (!field) throw new Error("STEP_INVALIDE");

        return prisma.servicesPerformer.update({
            where: { userId },
            data: {
                [field]: payload
            }
        });
    };

    async submitForReview(userId) {
        return prisma.servicesPerformer.update({
            where: { userId },
            data: {
                status: "PENDING_REVIEW"
            }
        });
    };

    async createOrUpdateVerification(userId, performerId, files = { documentUrl, selfieUrl }) {
        return await prisma.userVerification.upsert({
             
        })
    }
};

module.exports = new PerformerService();