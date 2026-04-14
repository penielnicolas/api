const { prisma } = require("../../../config/database");

class AdsService {
    async getAds({ page = 1, limit = 10, status, search }) {
        const skip = (page - 1) * limit;

        const where = {
            isActive: true,
            ...(status && { status }),
            ...(search && {
                OR: [
                    {
                        details: {
                            path: ['title'],
                            string_contains: search
                        }
                    },
                    {
                        user: {
                            firstName: {
                                contains: search,
                                mode: 'insensitive'
                            }
                        }
                    },
                    {
                        user: {
                            lastName: {
                                contains: search,
                                mode: 'insensitive'
                            }
                        }
                    }
                ]
            }),
        };

        const ads = await prisma.ad.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: Number(skip),
            take: Number(limit),
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        children: true,
                    }
                },
                images: true,
                user: true,
                moderation: true
            }
        });

        const counts = await prisma.ad.groupBy({
            by: ['status'],
            _count: true
        });

        const total = await prisma.ad.count({ where });

        return {
            ads,
            pagination: {
                total,
                page: Number(page),
                totalPages: Math.ceil(total / limit)
            },
            counts
        };
    }

    async approve(adId, moderatorId) {
        return await prisma.$transaction(async (tx) => {
            const ad = await tx.ad.update({
                where: { id: adId },
                data: {
                    status: 'APPROVED',
                    isActive: true,
                    publishedAt: new Date(),
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 jours
                }
            });
            await tx.adModeration.create({
                data: {
                    adId: ad.id,
                    status: 'APPROVED',
                    moderatorId,
                    notes: "Approuvé par modérateur",
                    moderatedAt: new Date()
                }
            });
            return ad;
        });
    }

    async reject(adId, moderatorId, reason) {
        return await prisma.$transaction(async (tx) => {
            const ad = await tx.ad.update({
                where: { id: adId },
                data: {
                    status: 'REJECTED',
                    isActive: false
                }
            });
            await tx.adModeration.create({
                data: {
                    adId: ad.id,
                    status: 'REJECTED',
                    moderatorId,
                    notes: reason,
                    moderatedAt: new Date()
                }
            });
            return ad;
        });
    }

    async pending() {
        const ads = await prisma.ad.findMany({
            where: {
                status: 'PENDING',
                isActive: true
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        emails: true
                    }
                },
                category: {
                    select: {
                        name: true,
                        slug: true
                    }
                }
            },
            orderBy: { createdAt: 'asc' }
        });

        return {
            data: ads,
            count: ads.length
        }
    };

    async approve(id, req) {
        const ad = await prisma.ad.findUnique({
            where: { id }
        });

        if (!ad) {
            throw new Error('Annonce non trouvée');
        }

        // Mettre à jour l'annonce
        const updatedAd = await prisma.ad.update({
            where: { id },
            data: {
                status: 'APPROVED',
                moderatedAt: new Date(),
                moderatedBy: req.user.id
            }
        });

        // Créer un log de modération
        await prisma.moderationLog.create({
            data: {
                moderatorId: req.user.id,
                action: 'APPROVED',
                details: {
                    oldStatus: ad.status,
                    newStatus: 'APPROVED'
                }
            }
        });

        return updatedAd;
    };

    async reject(id, reason, req) {
        const ad = await prisma.ad.findUnique({
            where: { id }
        });

        if (!ad) {
            throw new Error('Annonce non trouvée');
        }

        // Mettre à jour l'annonce
        const updatedAd = await prisma.ad.update({
            where: { id },
            data: {
                status: 'REJECTED',
                moderatedAt: new Date(),
                moderatedBy: req.user.id,
                rejectionReason: reason,
            }
        });

        // Créer un log de modération
        await prisma.moderationLog.create({
            data: {
                moderatorId: req.user.id,
                action: 'REJECTED',
                details: {
                    oldStatus: ad.status,
                    newStatus: 'REJECTED'
                }
            }
        });

        return updatedAd;
    };

    async stats() {
        const stats = await prisma.ad.groupBy({
            by: ['status'],
            _count: {
                id: true
            },
            where: {
                createdAt: {
                    gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 derniers jours
                }
            }
        });

        return stats;
    };
};

module.exports = new AdsService();