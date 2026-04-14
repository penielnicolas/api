const { prisma } = require("../config/database");

class StatusService {
    async createStatus(statusData) {
        const {
            userId,
            type,
            caption,
            imageUrl,
            backgroundColor = '#3498db',
            textColor = '#ffffff'
        } = statusData;

        // Calculer la date d'expiration (24 heures)
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        try {
            const status = await prisma.status.create({
                data: {
                    userId,
                    type,
                    caption,
                    imageUrl,
                    backgroundColor,
                    textColor,
                    expiresAt,
                    isActive: true,
                    views: 0
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true,
                        }
                    }
                }
            });

            return {
                success: true,
                data: this.formatStatus(status)
            };
        } catch (error) {
            console.error('Error creating status:', error);
            return {
                success: false,
                error: 'Erreur lors de la création du statut',
                details: error.message
            };
        }
    };

    // Obtenir les statuts actifs d'un utilisateur
    async getUserStatuses(userId, includeExpired = false) {
        try {
            const where = {
                userId,
                isActive: true
            };

            if (!includeExpired) {
                where.expiresAt = {
                    gt: new Date()
                };
            }

            const statuses = await prisma.status.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true,
                        }
                    },
                    views: {
                        select: {
                            userId: true,
                            viewedAt: true
                        }
                    }
                },
                orderBy: {
                    createdAt: 'desc'
                }
            });

            return {
                success: true,
                data: statuses.map(status => this.formatStatus(status))
            };
        } catch (error) {
            console.error('Error fetching user statuses:', error);
            return {
                success: false,
                error: 'Erreur lors de la récupération des statuts',
                details: error.message
            };
        }
    };

    // Obtenir tous les statuts actifs (pour le feed)
    async getActiveStatuses(viewerUserId = null, limit = 50) {
        try {
            const statuses = await prisma.status.findMany({
                where: {
                    isActive: true,
                    expiresAt: {
                        gt: new Date()
                    }
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true,
                        }
                    },
                    views: {
                        where: {
                            userId: viewerUserId
                        },
                        select: {
                            userId: true
                        }
                    }
                },
                orderBy: {
                    createdAt: 'desc'
                },
                take: limit
            });

            // Formater les statuts avec information "vu"
            const formattedStatuses = statuses.map(status => ({
                ...this.formatStatus(status),
                hasViewed: status.views.length > 0
            }));

            return {
                success: true,
                data: formattedStatuses
            };
        } catch (error) {
            console.error('Error fetching active statuses:', error);
            return {
                success: false,
                error: 'Erreur lors de la récupération des statuts',
                details: error.message
            };
        }
    };

    // Marquer un statut comme vu
    async markAsViewed(statusId, userId) {
        try {
            // Vérifier si l'utilisateur a déjà vu ce statut
            const existingView = await prisma.statusView.findUnique({
                where: {
                    statusId_userId: {
                        statusId,
                        userId
                    }
                }
            });

            if (existingView) {
                return {
                    success: true,
                    data: { alreadyViewed: true }
                };
            }

            // Créer la vue et incrémenter le compteur
            const [view, updatedStatus] = await prisma.$transaction([
                prisma.statusView.create({
                    data: {
                        statusId,
                        userId
                    }
                }),
                prisma.status.update({
                    where: { id: statusId },
                    data: {
                        views: {
                            increment: 1
                        }
                    }
                })
            ]);

            return {
                success: true,
                data: {
                    alreadyViewed: false,
                    views: updatedStatus.views
                }
            };
        } catch (error) {
            console.error('Error marking status as viewed:', error);
            return {
                success: false,
                error: 'Erreur lors du marquage du statut comme vu',
                details: error.message
            };
        }
    };

    // Supprimer un statut (soft delete)
    async deleteStatus(statusId, userId) {
        try {
            // Vérifier que l'utilisateur est propriétaire du statut
            const status = await prisma.status.findFirst({
                where: {
                    id: statusId,
                    userId
                }
            });

            if (!status) {
                return {
                    success: false,
                    error: 'Statut non trouvé ou non autorisé'
                };
            }

            const deletedStatus = await prisma.status.update({
                where: { id: statusId },
                data: {
                    isActive: false
                }
            });

            return {
                success: true,
                data: this.formatStatus(deletedStatus)
            };
        } catch (error) {
            console.error('Error deleting status:', error);
            return {
                success: false,
                error: 'Erreur lors de la suppression du statut',
                details: error.message
            };
        }
    };

    // Nettoyer les statuts expirés
    async cleanupExpiredStatuses() {
        try {
            const result = await prisma.status.updateMany({
                where: {
                    expiresAt: {
                        lt: new Date()
                    },
                    isActive: true
                },
                data: {
                    isActive: false
                }
            });

            return {
                success: true,
                data: {
                    deactivatedCount: result.count
                }
            };
        } catch (error) {
            console.error('Error cleaning up expired statuses:', error);
            return {
                success: false,
                error: 'Erreur lors du nettoyage des statuts expirés',
                details: error.message
            };
        }
    };

    // Obtenir les statistiques d'un utilisateur
    async getUserStats(userId) {
        try {
            const [totalStatuses, activeStatuses, totalViews, userStatuses] = await Promise.all([
                // Total des statuts créés
                prisma.status.count({
                    where: { userId }
                }),
                // Statuts actifs
                prisma.status.count({
                    where: {
                        userId,
                        isActive: true,
                        expiresAt: {
                            gt: new Date()
                        }
                    }
                }),
                // Total des vues sur tous les statuts
                prisma.status.aggregate({
                    where: { userId },
                    _sum: { views: true }
                }),
                // Derniers statuts
                prisma.status.findMany({
                    where: {
                        userId,
                        isActive: true,
                        expiresAt: {
                            gt: new Date()
                        }
                    },
                    take: 5,
                    orderBy: {
                        createdAt: 'desc'
                    }
                })
            ]);

            return {
                success: true,
                data: {
                    totalStatuses,
                    activeStatuses,
                    totalViews: totalViews._sum.views || 0,
                    recentStatuses: userStatuses.map(status => this.formatStatus(status))
                }
            };
        } catch (error) {
            console.error('Error fetching user stats:', error);
            return {
                success: false,
                error: 'Erreur lors de la récupération des statistiques',
                details: error.message
            };
        }
    };

    // Formater un statut pour le frontend
    formatStatus(status) {
        return {
            id: status.id,
            userId: status.userId,
            userFirstName: status.user.firstName,
            userLastName: status.user.lastName,
            userAvatar: status.user.avatar,
            type: status.type.toLowerCase(), // 'text' ou 'image'
            caption: status.caption,
            image: status.imageUrl,
            backgroundColor: status.backgroundColor,
            textColor: status.textColor,
            createdAt: status.createdAt,
            expiresAt: status.expiresAt,
            views: status.views,
            isActive: status.isActive,
            // Méthodes utilitaires
            isExpired: () => new Date() > new Date(status.expiresAt),
            getTimeAgo: () => this.calculateTimeAgo(status.createdAt)
        };
    }

    // Calculer le temps écoulé
    calculateTimeAgo(date) {
        const now = new Date();
        const created = new Date(date);
        const diffMs = now - created;
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        if (diffMinutes < 1) return 'À l\'instant';
        if (diffMinutes < 60) return `Il y a ${diffMinutes} min`;
        if (diffHours < 24) return `Il y a ${diffHours} h`;
        if (diffDays === 1) return 'Il y a 1 jour';
        if (diffDays < 7) return `Il y a ${diffDays} jours`;

        return created.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short'
        });
    }
};

module.exports = StatusService;