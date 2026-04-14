const { prisma } = require("../../../config/database");

class StatusesService {
    async getStatuses() {
        const now = new Date();

        return await prisma.status.findMany({
            where: {
                isActive: true,
                expiresAt: {
                    gt: now
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                _count: {
                    select: { statusViews: true }
                }
            }
        })
    };

    async myStatuses(userId) {
        const now = new Date();

        const statuses = await prisma.status.findMany({
            where: { userId: userId },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                _count: {
                    select: {
                        statusViews: true
                    }
                }
            }
        });

        return statuses.map(status => ({
            ...status,
            isExpired: status.expiresAt < now
        }));
    };

    async myActiveStatuses(userId) {
        return await prisma.status.findMany({
            where: {
                userId: userId,
                isActive: true,
                expiresAt: {
                    gt: new Date()
                }
            },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                _count: {
                    select: { statusViews: true }
                }
            }
        });
    };

    async myExpiredStatuses(userId) {
        return prisma.status.findMany({
            where: {
                userId: userId,
                OR: [
                    { isActive: false },
                    { expiresAt: { lte: new Date() } }
                ]
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
    };

    async createStatus({
        userId,
        type,
        caption,
        imageUrl,
        backgroundColor,
        textColor
    }) {
        const status = await prisma.status.create({
            data: {
                userId,
                type,
                caption,
                imageUrl,
                backgroundColor,
                textColor,
                expiresAt
            }
        });

        return status;
    };

    // SOFT DELETE RECOMMANDE
    async deleteStatus(userId, statusId) {
        return await prisma.status.updateMany({
            where: {
                id: statusId,
                userId: userId
            },
            data: {
                isActive: false
            }
        })
    };

    async viewStatus(userId, statusId) {
        
    };
};

module.exports = new StatusesService();