const { prisma } = require("../../../config/database");

class OrderService {
    async create(payload, userId) {
        const {
            shortName,
            description,
            place,
            budgetAmount,
            budgetUnit,
            deadlineMode,
            deadlineDate,
            deadlineFrom,
            deadlineTo,
            canUsePhone,
            categorySlug,
            serviceSlug,
            fileUrl,
            fileType,
            fileSize
        } = payload;

        const category = await prisma.serviceCategory.findUnique({
            where: { slug: categorySlug }
        });
        if (!category) throw new Error("Catégorie invalide");

        const service = await prisma.service.findFirst({
            where: {
                slug: serviceSlug,
                categoryId: category.id
            }
        });
        if (!service) throw new Error("Service invalide");

        const order = await prisma.servicesOrder.create({
            data: {
                shortName,
                description,
                place,
                budgetAmount: budgetAmount ? Number(budgetAmount) : null,
                budgetUnit,
                deadlineMode,
                deadlineDate: deadlineDate ? new Date(deadlineDate) : null,
                deadlineFrom: deadlineFrom ? new Date(deadlineFrom) : null,
                deadlineTo: deadlineTo ? new Date(deadlineTo) : null,
                canUsePhone,

                fileUrl,
                fileType,
                fileSize,

                user: { connect: { id: userId } },
                category: { connect: { id: category.id } },
                service: { connect: { id: service.id } }
            }
        });

        return { success: true, order };
    };
};

module.exports = new OrderService();