const { prisma } = require("../../../config/database");
const feedEventService = require("../../account/services/feed-event.service");
const userService = require("../../account/services/user.service");
const moderationService = require("./moderation.service");
const notificationsService = require("./notifications.service");
const plansService = require("./plans.service");

// ─── Durée d'une story en millisecondes ─────────────────────
const STORY_DURATION_MS = 24 * 60 * 60 * 1000  // 24h

class PostService {
    async getPostById(postId) {
        // Vérifier l'annonce
        const post = await prisma.ad.findUnique({
            where: {
                id: postId,
                isActive: true,
                status: 'ACTIVE',
            },
            include: {
                clicks: true,
                user: true,
                images: true,
                views: true,
                clicks: true,
                shares: true,
                saves: true,
                reports: true,
                reposts: true,
                comments: true,
                reactions: true,
                category: {
                    include: { children: true, }
                }
            },
        });

        const formatedResponse = {
            id: post.id,
            details: post.details,
            clicks: post.clicks,
            user: post.user,
            images: post.images,
            views: post.views,
            clicks: post.clicks,
            shares: post.shares,
            saves: post.saves,
            reports: post.reports,
            reposts: post.reposts,
            comments: post.comments,
            reactions: post.reactions,
            category: post.category,
            subcategory: post.subcategory,
            location: post.location,
            publishedAt: post.publishedAt,
            children: post.category.children
        };

        return formatedResponse;
    };

    async getMany() {
        return await prisma.ad.findMany({
            where: {
                status: 'ACTIVE',
                isActive: true
            },
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        createdAt: true,
                        avatar: true,
                        type: true
                    }
                },
                category: true,
                reactions: true,
                images: true,
                shares: true,
                clicks: true,
                comments: true,
                saves: true,
                store: true,
                reports: true,
                reposts: true,
            },
            orderBy: {
                publishedAt: 'desc'
            },
            take: 50,
        });
    };

    async userReactions(userId, page = 1, limit = 20) {
        const skip = (page - 1) * limit;

        console.log('🔄 Fetching user reactions:', { userId, page, limit, skip });

        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true }
        });

        if (!user) {
            throw new Error("Utilisateur non trouvé");
        }

        const [reactions, total] = await Promise.all([
            prisma.adReaction.findMany({
                where: {
                    userId: userId
                },
                include: {
                    ad: {
                        select: {
                            id: true,
                            author: true,
                            location: true,
                            category: true,
                            categoryId: true,
                            subcategory: true,
                            images: true,
                            details: true,
                            createdAt: true,
                        }
                    }
                },
                orderBy: {
                    createdAt: "desc"
                },
                skip: skip,
                take: limit
            }),
            prisma.adReaction.count({
                where: {
                    userId: userId
                }
            })
        ]);

        console.log(`✅ Found ${reactions.length} reactions for user ${userId}`);

        // Formater la réponse
        const formattedReactions = reactions.map(reaction => ({
            id: reaction.id,
            type: reaction.type,
            createdAt: reaction.createdAt,
            ad: {
                id: reaction.ad.id,
                details: reaction.ad.details,
                images: reaction.ad.images,
                author: reaction.ad.author,
                category: reaction.ad.category,
                subcategory: reaction.ad.subcategory,
                location: reaction.ad.location,
                createdAt: reaction.ad.createdAt
            }
        }));

        const pagination = {
            page, limit, total, pages: Math.ceil(total / limit)
        }

        return {
            success: true,
            reactions: formattedReactions,
            pagination: pagination
        }
    };

    async userPosts(userId, { page, limit, status, search }) {
        const skip = (page - 1) * limit;

        // ── Filtre where ────────────────────────────────────────
        const where = {
            userId,
            ...(status ? { status } : {}),
            ...(search ? {
                searchText: { contains: search, mode: 'insensitive' }
            } : {}),
        }

        // Compter le nombre total
        const total = await prisma.ad.count({ where });

        // Récupérer les annonces avec pagination et tri
        const ads = await prisma.ad.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                images: { take: 1 }, // première image pour l'affichage
                category: { select: { id: true, name: true, slug: true } }
            }
        });

        return {
            ads,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    };

    async reactions(userId, postId) {
        const ad = await prisma.ad.findUnique({
            where: { id: postId },
            select: {
                likeCount: true,
                loveCount: true,
                totalReactions: true,
                reactions: userId ? {
                    where: { userId: userId },
                    select: { type: true }
                } : false
            }
        });

        if (!ad) throw new Error("Annonce introuvable");

        const userReaction = ad.reactions?.[0]?.type || null;
        const counts = {
            like: ad.likeCount,
            love: ad.loveCount,
            total: ad.totalReactions
        }

        return { success: true, reactions: userReaction, counts: counts }
    };

    async create(userId, postData) {
        const { category, subcategory, details, images, location, storeId } = postData;

        // Vérifier utilisateur
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, firstName: true, lastName: true, isActive: true, status: true, type: true }
        });

        if (!user || !user.isActive) {
            throw new Error("Utilisateur non trouvé");
        };

        // Vérifier catégorie
        const categoryExists = await prisma.adCategory.findUnique({
            where: { slug: category },
            select: { id: true, name: true, slug: true, isActive: true }
        });

        if (!categoryExists || !categoryExists.isActive) {
            throw new Error("Catégorie invalide ou inactive");
        };

        const quotas = await plansService.getUserQuotas(userId);
        const categoryQuota = quotas.byCategory.find(q => q.categoryId === categoryExists.id);
        if (!categoryQuota || categoryQuota.remaining <= 0) {
            const msg = categoryQuota?.total === 0
                ? `Aucune annonce gratuite n'est autorisée dans cette catégorie.`
                : `Vous avez atteint votre limite d'annonces dans cette catégorie (${categoryQuota.used}/${categoryQuota.total}). Achetez une annonce supplémentaire ou passez à un forfait payant.`;
            throw new Error(msg);
        }

        // --- Build Search Text ---
        const buildSearchText = ({ details, location, category, subcategory, user }) => {
            const title = details?.title || "";
            const description = details?.description || "";
            const locationValues = location ? Object.values(location).join(" ") : "";
            const categoryName = category?.name || "";
            const authorName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

            const raw = `
            ${title}
            ${description}
            ${locationValues}
            ${categoryName}
            ${subcategory || ""}
            ${authorName}
        `;

            return raw
                .toLowerCase()
                .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9\s]/g, " ")
                .replace(/\s+/g, " ")
                .trim();
        };

        // Construction adData
        const adData = {
            userId,
            category: categoryExists.slug,
            categoryId: categoryExists.id,
            subcategory,
            details: details || {},
            images: images || [],
            location: location || {},
            user,
            storeId
        };

        const searchText = buildSearchText({
            details: adData.details,
            location: adData.location,
            category: categoryExists,
            subcategory: adData.subcategory,
            user: adData.user
        });

        // --- Process de modération ---
        const moderationResult = await moderationService.process(adData, searchText, userId);

        if (moderationResult.status === 'APPROVED') {
            // Notification push
            setImmediate(() => {
                notificationsService.send({
                    userId,
                    type: 'AD_APPROVED',  // ESCROW_FUNDED ou créer AD_APPROVED
                    data: { adTitle: details.title, adId: moderationResult.ad.id },
                    url: `/category/${categoryExists.slug}/${subcategory}/${moderationResult.ad.id}`
                }).catch(() => { })

                // Initialiser le feedScore
                feedEventService.logEvent({
                    userId,
                    type: 'CLICK',  // premier signal positif
                    adId: moderationResult.ad.id,
                    categorySlug: categoryExists.slug,
                    source: 'creation',
                }).catch(() => { })
            });

            return { status: 'APPROVED', data: moderationResult.ad }
        }

        if (moderationResult.status === 'REJECTED') {
            // ← AJOUTER notification
            setImmediate(() => {
                notificationsService.send({
                    userId,
                    type: 'SYSTEM_ALERT',
                    data: {
                        title: 'Annonce refusée',
                        message: `"${details.title}" — ${moderationResult.reasons.join(', ')}`,
                        url: '/dashboard/ads',
                    }
                }).catch(() => { })
            })

            return { status: 'REJECTED', reasons: moderationResult.reasons }
        }

        return {
            id: moderationResult.ad.id,
            title: moderationResult.ad.details.title,
            status: moderationResult.ad.status,
            estimatedWaitTime: moderationResult.estimatedWaitTime,
            createdAt: moderationResult.ad.createdAt
        };
    }

    async react(postId, userId, reactionType, req) {
        // 1. Validation des paramètres
        if (!postId || !userId || !reactionType) {
            throw new Error("Paramètres manquants");
        }

        const validTypes = ['LIKE', 'LOVE'];
        if (!validTypes.includes(reactionType)) {
            throw new Error("Type de réaction invalide");
        }

        // 2. Vérifier l'existence de l'annonce
        const ad = await prisma.ad.findUnique({
            where: { id: postId },
            include: { category: true }
        });
        if (!ad) {
            throw new Error("Annonce introuvable");
        }

        try {
            // 3. Transaction pour garantir la cohérence
            const result = await prisma.$transaction(async (tx) => {
                // Vérifier si l'utilisateur a déjà réagi
                const existingReaction = await tx.adReaction.findUnique({
                    where: {
                        postId_userId: {
                            postId,
                            userId
                        }
                    }
                });

                let likeCountChange = 0;
                let loveCountChange = 0;
                let userReaction = null;

                if (existingReaction) {
                    // Cas 1 : Même réaction → suppression
                    if (existingReaction.type === reactionType) {
                        await tx.adReaction.delete({
                            where: { id: existingReaction.id }
                        });

                        if (reactionType === 'LIKE') likeCountChange = -1;
                        else if (reactionType === 'LOVE') loveCountChange = -1;

                        userReaction = null;
                    }
                    // Cas 2 : Changement de réaction
                    else {
                        await tx.adReaction.update({
                            where: { id: existingReaction.id },
                            data: { type: reactionType }
                        });

                        // Retirer l'ancienne réaction
                        if (existingReaction.type === 'LIKE') likeCountChange = -1;
                        else if (existingReaction.type === 'LOVE') loveCountChange = -1;

                        // Ajouter la nouvelle
                        if (reactionType === 'LIKE') likeCountChange += 1;
                        else if (reactionType === 'LOVE') loveCountChange += 1;

                        userReaction = reactionType;
                    }
                } else {
                    // Cas 3 : Nouvelle réaction
                    await tx.adReaction.create({
                        data: {
                            postId,
                            userId,
                            type: reactionType
                        }
                    });

                    if (reactionType === 'LIKE') likeCountChange = 1;
                    else if (reactionType === 'LOVE') loveCountChange = 1;

                    userReaction = reactionType;
                }

                // Mettre à jour les compteurs de l'annonce
                const updatedAd = await tx.ad.update({
                    where: { id: postId },
                    data: {
                        likeCount: { increment: likeCountChange },
                        loveCount: { increment: loveCountChange },
                        totalReactions: { increment: likeCountChange + loveCountChange }
                    }
                });

                return {
                    counts: {
                        like: updatedAd.likeCount,
                        love: updatedAd.loveCount,
                        total: updatedAd.totalReactions
                    },
                    userReaction
                };
            });

            // ── Déclencher la notification si nouvelle réaction ──────────
            // userReaction !== null = réaction créée ou changée (pas un unlike)
            if (result.userReaction !== null && ad.userId !== userId) {
                // Ne pas notifier le vendeur de ses propres réactions
                setImmediate(() => {
                    notificationsService.send({
                        userId: ad.userId,          // le propriétaire de l'annonce
                        type: 'AD_LIKED',
                        role: 'default',
                        data: {
                            reactorName: req.user?.firstName + ' ' + req.user?.lastName ?? 'Quelqu\'un',
                            reactionType: result.userReaction,  // 'LIKE' | 'LOVE'
                            adTitle: ad.details?.titre_annonce,
                            adId: ad.id,
                            url: `/category/${ad.category.slug}/${ad.subcategory}/${ad.id}`,
                        },
                    }).catch(err => console.error('[notif] AD_LIKED failed:', err))
                })
            }

            return { success: true, data: result };
        } catch (error) {
            console.error('❌ Erreur lors de la réaction:', error);
            throw new Error("Impossible de traiter la réaction");
        }
    }

    async view(postId, userId) {
        // Vérifier l'annonce
        const ad = await prisma.ad.findUnique({
            where: { id: postId },
            select: { id: true, isActive: true, status: true, userId: true, category: true }
        });
        if (!ad) throw new Error("Annonce introuvable");
        if (!ad.isActive || ad.status !== 'ACTIVE') throw new Error("Annonce non disponible");
        if (ad.userId === userId) throw new Error("Auto-visite non comptabilisée");

        // Vérifier la dernière vue
        const lastView = await prisma.adView.findFirst({
            where: { adId: postId, userId },
            orderBy: { createdAt: 'desc' }
        });

        const now = new Date();
        const thirtyMinutesAgo = new Date(now - 30 * 60 * 1000);

        // Si une vue récente existe, on ne fait rien
        if (lastView && lastView.createdAt > thirtyMinutesAgo) {
            return { success: true, viewId: lastView.id, alreadyCounted: true };
        }

        // Sinon, on crée une nouvelle vue et on incrémente le compteur
        const result = await prisma.$transaction(async (tx) => {
            const newView = await tx.adView.create({
                data: { adId: postId, userId }
            });
            await tx.ad.update({
                where: { id: postId },
                data: { viewedCount: { increment: 1 } }
            });
            return newView;
        });

        setImmediate(() => {
            // Initialiser le feedScore
            feedEventService.logEvent({
                userId,
                type: 'VIEW',  // premier signal positif
                adId: postId,
                categorySlug: ad.category.slug,
                source: 'feed',
            }).catch(() => { })
        })

        return { success: true, viewId: result.id, ad };
    }

    async shareStatus(postId, userId) {
        const shared = await prisma.adShare.findUnique({
            where: { userId_adId: { userId, adId: postId } }
        });

        return shared;
    };

    async share(postId, userId, req) {
        // Vérifier si l'annonce existe et est active
        const ad = await prisma.ad.findUnique({
            where: {
                id: postId,
                isActive: true,
                status: 'ACTIVE'
            },
            select: {
                id: true,
                user: true,
                userId: true,
                details: true,
                category: true,
                subcategory: true,
            }
        });

        if (!ad) {
            throw new Error("Annonce introuvable");
        }

        // Récupérer le nombre total de partages AVANT l'opération (pour debug)
        const initialShareCount = await prisma.adShare.count({
            where: { adId: postId }
        });
        console.log(`📊 Initial share count: ${initialShareCount}`);

        // Vérifier si l'utilisateur a déjà partagé cette annonce récemment
        const existingShare = await prisma.adShare.findFirst({
            where: {
                adId: postId,
                userId: userId,
                createdAt: {
                    gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
                }
            }
        });

        let shareAction = 'updated';

        if (existingShare) {
            await prisma.adShare.update({
                where: { id: existingShare.id },
                data: { createdAt: new Date() }
            });
            console.log(`🔄 Updated existing share`);
        } else {
            const result = await prisma.$transaction(async (tx) => {
                await prisma.adShare.create({
                    data: {
                        adId: postId,
                        userId: userId,
                    },
                    select: { id: true }
                });

                await prisma.ad.update({
                    where: { id: postId },
                    data: {
                        sharedCount: {
                            increment: 1
                        },
                    }
                })
            })
            shareAction = 'created';
            console.log(`✅ Created new share`);
        }

        // Récupérer le nombre total de partages APRÈS l'opération
        const finalShareCount = await prisma.adShare.count({
            where: { adId: postId }
        });

        console.log(`📊 Final share count: ${finalShareCount}`);
        console.log(`👥 Total unique users who shared: ${await prisma.adShare.groupBy({
            by: ['userId'],
            where: { adId: postId },
            _count: { userId: true }
        }).then(result => result.length)}`);

        setImmediate(() => {
            notificationsService.send({
                userId: ad.userId,          // le propriétaire de l'annonce
                type: 'AD_SHARED',
                role: 'default',
                data: {
                    reactorName: req.user?.firstName + ' ' + req.user?.lastName ?? 'Quelqu\'un',
                    adTitle: ad.details?.titre_annonce,
                    adId: ad.id,
                    url: `/category/${ad.category.slug}/${ad.subcategory}/${ad.id}`,
                },
            }).catch(err => console.error('[notif] AD_LIKED failed:', err))

            // Initialiser le feedScore
            feedEventService.logEvent({
                userId,
                type: 'SHARE',  // premier signal positif
                adId: postId,
                categorySlug: ad.category.slug,
                source: 'feed',
            }).catch(() => { })
        })

        return {
            success: true,
            shareCount: finalShareCount, // 🔥 TOTAL de tous les partages
            hasShared: true,
            action: shareAction,
            previousCount: initialShareCount
        }
    };

    async click(postId, userId) {
        // Vérifier l'annonce
        const ad = await prisma.ad.findUnique({
            where: { id: postId, isActive: true, status: 'ACTIVE' },
            select: { id: true }
        });
        if (!ad) throw new Error("Annonce introuvable ou inactive");

        // Vérifier le dernier clic
        const lastClick = await prisma.adClick.findFirst({
            where: { adId: postId, userId },
            orderBy: { createdAt: 'desc' }
        });

        const now = new Date();
        const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);

        // Si un clic récent existe, on ne fait rien
        if (lastClick && lastClick.createdAt > twoHoursAgo) {
            return { success: true, clickId: lastClick.id, alreadyCounted: true };
        }

        // Sinon, on crée un nouveau clic et on incrémente le compteur
        const result = await prisma.$transaction(async (tx) => {
            const newClick = await tx.adClick.create({
                data: { adId: postId, userId }
            });
            await tx.ad.update({
                where: { id: postId },
                data: { clickedCount: { increment: 1 } }
            });
            return newClick;
        });

        return { success: true, clickId: result.id };
    }

    async saveStatus(postId, userId) {
        const saved = await prisma.adSave.findUnique({
            where: { userId_adId: { userId, adId: postId } }
        });

        return saved;
    }

    async save(postId, userId, req) {
        // Vérifier existence de l'annonce et son statut
        const ad = await prisma.ad.findUnique({
            where: { id: postId, isActive: true, status: 'ACTIVE' },
            select: { id: true, userId: true, details: true, category: { select: { slug: true } }, subcategory: true }
        });
        if (!ad) throw new Error("Annonce introuvable");

        // Vérifier si l'utilisateur a déjà sauvegardé
        const existing = await prisma.adSave.findUnique({
            where: { userId_adId: { userId, adId: postId } }// utiliser la contrainte unique
        });

        let saved = false;
        let saveCountChange = 0;
        let action = '';

        if (existing) {
            // Supprimer la sauvegarde (un-save)
            await prisma.adSave.delete({ where: { id: existing.id } });
            saveCountChange = -1;
            action = 'removed';
            saved = false;
        } else {
            // Ajouter une sauvegarde
            await prisma.adSave.create({ data: { adId: postId, userId } });
            saveCountChange = 1;
            action = 'added';
            saved = true;
        }

        // Mettre à jour le compteur sur l'annonce
        const updatedAd = await prisma.ad.update({
            where: { id: postId },
            data: { savedCount: { increment: saveCountChange } }
        });

        // Log événement feed (si ajout)
        if (saved) {
            setImmediate(() => {
                notificationsService.send({
                    userId: ad.userId,          // le propriétaire de l'annonce
                    type: 'AD_SAVED',
                    role: 'default',
                    data: {
                        reactorName: req.user?.firstName + ' ' + req.user?.lastName ?? 'Quelqu\'un',
                        adTitle: ad.details?.titre_annonce,
                        adId: ad.id,
                        url: `/category/${ad.category.slug}/${ad.subcategory}/${ad.id}`,
                    },
                }).catch(err => console.error('[notif] AD_LIKED failed:', err))

                feedEventService.logEvent({
                    userId,
                    type: 'SAVE',
                    adId: postId,
                    categorySlug: ad.category.slug,
                    source: 'feed',
                }).catch(() => { });
            });
        }

        return {
            success: true,
            saved, // nouveau statut
            count: updatedAd.savedCount,
            action
        };
    }

    async repost({ adId, userId, comment = null }) {
        // 1. Vérifier que l'annonce existe et est active
        const ad = await prisma.ad.findUnique({
            where: { id: adId, status: 'ACTIVE', isActive: true },
            include: {
                user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                category: true,
                reposts: {
                    where: { userId }
                }
            },
        });

        if (!ad) throw new Error("Annonce introuvable");

        // 2. Créer le repost (upsert — pas de doublon)
        const repostRecord = await prisma.adRepost.upsert({
            where: { adId_userId: { adId, userId } },
            update: { comment },   // Met à jour le commentaire si déjà reposté
            create: { adId, userId, comment },
        });

        // 3. Incrémenter le compteur sur l'annonce
        const updated = await prisma.ad.update({
            where: { id: adId },
            data: { repostedCount: { increment: 1 } },
            select: { repostedCount: true },
        });

        // 4. Notifier le vendeur (non bloquant)
        setImmediate(() => {
            const reposter = { firstName: ad.user.firstName, lastName: ad.user.lastName }  // enrichir avec le nom si disponible

            notificationsService.send({
                userId: ad.userId,
                type: 'AD_REPOSTED',
                role: 'default',
                data: {
                    reposterName: reposter.firstName + ' ' + reposter.lastName ?? 'Quelqu\'un',
                    adTitle: ad.details?.titre_annonce,
                    adId: ad.id,
                    comment,
                    url: `/category${ad.category.slug}/${ad.subcategory}/${ad.id}`,
                },
            }).catch(err => console.error('[repost] notif error:', err));

            // Log événement feed
            userService.logEvent({
                userId,
                type: 'REPOST',
                adId,
                categorySlug: ad.category.slug,
                source: 'feed',
            }).catch(() => { })
        });

        return {
            success: true,
            repostId: repostRecord.id,
            repostCount: updated.repostedCount,
            isRepostedByCurrentUser: ad.reposts.length,
            isReposted: true,
        }
    }

    async repostWithStory({ adId, userId }) {
        const ad = await prisma.ad.findUnique({
            where: { id: adId, status: 'ACTIVE', isActive: true },
            select: { id: true, details: true, status: true, user: true, category: true },
        });

        if (!ad) throw new Error('Annonce introuvable');

        const expiresAt = new Date(Date.now() + STORY_DURATION_MS);

        // Créer ou réactiver la story (upsert)
        const story = await prisma.adStory.upsert({
            where: { adId_userId: { adId, userId } },
            update: { expiresAt },   // Réinitialise le timer à 24h
            create: { adId, userId, expiresAt },
        })

        // Log événement feed
        setImmediate(() => {
            userService.logEvent({
                userId,
                type: 'SHARE',
                adId,
                categorySlug: ad.category.slug,
                source: 'feed',
            }).catch(() => { })
        })

        return {
            success: true,
            storyId: story.id,
            expiresAt: story.expiresAt,
            isReposted: true,
            repostCount: null,  // Stories n'incrémentent pas repostCount
        }
    }

    async undoRepost({ adId, userId }) {
        const existing = await prisma.adRepost.findUnique({
            where: { adId_userId: { adId, userId } },
        })
        if (!existing) throw new ServiceError('NOT_FOUND', 'Repost introuvable')

        await prisma.adRepost.delete({ where: { id: existing.id } })

        const updated = await prisma.ad.update({
            where: { id: adId },
            data: { repostedCount: { decrement: 1 } },
            select: { repostedCount: true },
        })

        return {
            success: true,
            repostCount: updated.repostedCount,
            isReposted: false,
        }
    }

    async delete(postId, userId) {
        const ad = await prisma.ad.findUnique({
            where: {
                id: postId,
                authorId: userId
            }
        });

        if (!ad) {
            throw new Error("Vous n'avez pas l'autorisation");
        }

        await prisma.ad.update({
            where: {
                id: postId,
                authorId: userId,
            },
            data: {
                status: 'INACTIVE',
                updatedAt: new Date(),
            }
        });

        return { success: true }
    };

    async related(postId) {
        const now = new Date();
        // Vérifier l'annonce
        const ad = await prisma.ad.findUnique({
            where: {
                id: postId,
                status: 'ACTIVE',
                isActive: true,

            },
            select: {
                id: true,
                isActive: true,
                status: true,
                categoryId: true,
                user: true,
            }
        });

        if (!ad) {
            throw new Error("Annonce introuvable");
        }

        const related = await prisma.ad.findMany({
            where: {
                id: { not: postId },
                categoryId: ad.categoryId,
                status: 'ACTIVE',
                isActive: true,
                expiresAt: { gt: now }, // s'assurer que l'annonce n'est pas expirée
            },
            select: {
                id: true,
                details: true,
                location: true,
                category: true,
                subcategory: true,
                user: true,
                images: true,
                isActive: true,
                views: true,
                clicks: true,
                shares: true,
                saves: true,
                reactions: true,
                createdAt: true,
                publishedAt: true,
                status: true,
            }
        });

        if (related.length === 0) {
            throw new Error("Aucune annonce connexe trouvée");
        }

        return { success: true, data: related };
    };

    async getAdsByCategory(categoryId) {
        const now = new Date();
        const category = await prisma.adCategory.findUnique({
            where: { slug: categoryId, isActive: true },
            select: { id: true }
        });

        if (!category) {
            throw new Error("Catégorie non trouvée")
        }

        const ads = await prisma.ad.findMany({
            where: {
                categoryId: category.id,
                expiresAt: { gt: now },
                status: 'ACTIVE',
                isActive: true
            },
            include: {
                user: true,
                images: true,
                reactions: true,
                saves: true,
                shares: true,
                clicks: true,
            },
            orderBy: {
                createdAt: 'desc'
            },
        });

        return ads;
    }

    async getAdsByUserId(userId) {
        return await prisma.ad.findMany({
            where: { userId, isActive: true, status: 'ACTIVE' },
            include: {
                category: true,
                reactions: true,
                images: true,
                shares: true,
                clicks: true,
                comments: true,
                saves: true,
                store: true,
                reports: true,
                reposts: true,
            },
            orderBy: {
                createdAt: 'desc'
            },
            take: 50,
        })
    };
};

module.exports = new PostService();