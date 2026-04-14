const { prisma } = require("../../../config/database");
const notificationsService = require("./notifications.service");

class MessageService {
    // Récupérer toutes les conversations de l'utilisateur
    async getConversations(userId) {
        // Trouver tous les participants où l'utilisateur est présent
        const participants = await prisma.adsConversationParticipant.findMany({
            where: { userId },
            include: {
                conversation: {
                    include: {
                        post: { select: { id: true, details: true, images: true } },
                        participants: {
                            include: {
                                user: { select: { id: true, firstName: true, lastName: true, avatar: true } }
                            },
                            where: { userId: { not: userId } } // l'autre participant
                        },
                        messages: {
                            orderBy: { createdAt: 'desc' },
                            take: 1 // dernier message
                        }
                    }
                }
            },
            orderBy: { conversation: { lastMessageAt: 'desc' } }
        });

        // Transformer pour renvoyer une liste de conversations avec les infos utiles
        return participants.map(p => ({
            id: p.conversation.id,
            post: p.conversation.post ? {
                id: p.conversation.post.id,
                title: p.conversation.post.details?.title,
                image: p.conversation.post.images?.[0]?.url ?? null
            } : null,
            otherUser: p.conversation.participants[0]?.user || null,
            lastMessage: p.conversation.messages[0] || null,
            lastMessageAt: p.conversation.lastMessageAt,
            createdAt: p.conversation.createdAt
        }));
    }

    // Récupérer les messages d'une conversation avec pagination
    async getMessages(userId, conversationId, { page = 1, limit = 20 }) {
        // Vérifier que l'utilisateur est participant
        const participant = await prisma.adsConversationParticipant.findUnique({
            where: {
                conversationId_userId: {
                    conversationId,
                    userId
                }
            }
        });
        if (!participant) throw new Error('Accès non autorisé à cette conversation');

        const skip = (page - 1) * limit;
        const messages = await prisma.adsConversationMessage.findMany({
            where: { conversationId },
            orderBy: { createdAt: 'asc' },
            skip,
            take: limit,
            include: {
                sender: { select: { id: true, firstName: true, lastName: true, avatar: true } }
            }
        });

        const total = await prisma.adsConversationMessage.count({ where: { conversationId } });
        return {
            messages,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    // Initialiser une conversation (créer ou récupérer existante) avec un premier message
    async initiateConversation(userId, otherUserId, postId, req) {
        // Vérifier que les utilisateurs existent
        const [user1, user2] = await Promise.all([
            prisma.user.findUnique({ where: { id: userId } }),
            prisma.user.findUnique({ where: { id: otherUserId } })
        ]);
        if (!user1 || !user2) throw new Error('Utilisateur introuvable');

        const ad = await prisma.ad.findUnique({
            where: { id: postId },
            include: {
                category: {
                    select: {
                        id: true,
                        slug: true,
                        name: true,
                    }
                }
            }
        });

        // Créer une nouvelle conversation
        const conversation = await prisma.$transaction(async (tx) => {
            const newConv = await tx.adsConversation.create({
                data: {
                    postId,
                    lastMessageAt: new Date()
                }
            });

            // Ajouter les deux participants
            await tx.adsConversationParticipant.createMany({
                data: [
                    { conversationId: newConv.id, userId },
                    { conversationId: newConv.id, userId: otherUserId }
                ]
            });
            return tx.adsConversation.findUnique({
                where: { id: newConv.id },
                include: {
                    participants: { include: { user: true } },
                    messages: { orderBy: { createdAt: 'desc' }, take: 1 },
                    post: true,
                }
            });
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

        return conversation;
    }

    // Envoyer un message dans une conversation existante
    async sendMessage(userId, conversationId, content) {
        // Vérifier que l'utilisateur est participant et récupérer l'autre participant
        const participant = await prisma.adsConversationParticipant.findUnique({
            where: {
                conversationId_userId: {
                    conversationId,
                    userId
                }
            },
            include: {
                conversation: {
                    include: {
                        participants: {
                            where: { userId: { not: userId } }, // l'autre participant
                            include: { user: true }
                        }
                    }
                }
            }
        });
        if (!participant) throw new Error('Accès non autorisé');

        const otherUser = participant.conversation.participants[0]?.user;
        if (!otherUser) throw new Error('Autre participant introuvable');

        // Créer le message
        const message = await prisma.adsConversationMessage.create({
            data: {
                conversationId,
                senderId: userId,
                content
            },
            include: {
                sender: { select: { id: true, firstName: true, lastName: true, avatar: true } }
            }
        });

        // Mettre à jour la date du dernier message
        await prisma.adsConversation.update({
            where: { id: conversationId },
            data: { lastMessageAt: new Date() }
        });

        // Envoyer la notification de manière asynchrone (ne bloque pas la réponse)
        setImmediate(async () => {
            try {
                await notificationsService.send({
                    userId: otherUser.id,
                    type: 'AD_NEW_MESSAGE',
                    role: 'default',
                    data: {
                        senderName: `${message.sender.firstName} ${message.sender.lastName}`,
                        message: message.content,
                        url: `/dashboard/messages`,
                    },
                });
            } catch (err) {
                console.error('❌ Erreur envoi notification:', err);
            }
        });

        return message;
    }
}

module.exports = new MessageService();