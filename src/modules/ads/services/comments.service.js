const { prisma } = require("../../../config/database");
const notificationsService = require("./notifications.service");

class CommentsService {
    async getCommentsByPost(postId) {
        // Récupère les commentaires d'une annonce, avec leurs réponses
        const comments = await prisma.adComment.findMany({
            where: { adId: postId, parentId: null }, // commentaires racines uniquement
            orderBy: { createdAt: 'desc' },
            include: {
                author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                replies: {
                    include: {
                        author: { select: { id: true, firstName: true, lastName: true, avatar: true } }
                    },
                    orderBy: { createdAt: 'asc' }
                }
            }
        });
        return comments;
    }

    async createComment(userId, postId, content, parentId = null, req) {
        // Vérifier que l'annonce existe
        const ad = await prisma.ad.findUnique({
            where: { id: postId },
            include: { category: true }
        });
        if (!ad) throw new Error("Annonce introuvable");

        // Si parentId est fourni, vérifier que le commentaire parent existe
        if (parentId) {
            const parent = await prisma.adComment.findUnique({
                where: { id: parentId }
            });
            if (!parent) throw new Error("Commentaire parent introuvable");
            // Optionnel : vérifier que le parent appartient à la même annonce
            if (parent.adId !== postId) throw new Error("Le commentaire parent ne correspond pas à cette annonce");
        }

        // Créer le commentaire
        const comment = await prisma.adComment.create({
            data: {
                content,
                adId: postId,
                authorId: userId,
                parentId
            },
            include: {
                author: { select: { id: true, firstName: true, lastName: true, avatar: true } }
            }
        });

        // Incrémenter le compteur de commentaires sur l'annonce
        await prisma.ad.update({
            where: { id: postId },
            data: { commentsCount: { increment: 1 } }
        });

        // ── Déclencher la notification si nouvelle réaction ──────────
        // userReaction !== null = réaction créée ou changée (pas un unlike)
        if (ad.userId !== userId) {
            // Ne pas notifier le vendeur de ses propres réactions
            setImmediate(() => {
                notificationsService.send({
                    userId: ad.userId,          // le propriétaire de l'annonce
                    type: 'AD_COMMENTED',
                    role: 'default',
                    data: {
                        reactorName: req.user?.firstName + ' ' + req.user?.lastName ?? 'Quelqu\'un',
                        // reactionType: result.userReaction,  // 'LIKE' | 'LOVE'
                        adTitle: ad.details?.title,
                        adId: ad.id,
                        url: `/category/${ad.category.slug}/${ad.subcategory}/${ad.id}/comments`,
                    },
                }).catch(err => console.error('[notif] AD_LIKED failed:', err))
            })
        }

        return comment;
    }
}

module.exports = new CommentsService();