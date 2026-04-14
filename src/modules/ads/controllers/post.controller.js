const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const feedEventService = require("../../account/services/feed-event.service");
const postService = require("../services/post.service");

class PostController {
    getPostById = catchAsync(async (req, res, next) => {
        const { postId } = req.params;

        if (!postId) {
            return next(new AppError("ID de l'annonce manquant", 400));
        }

        const post = await postService.getPostById(postId);

        res.status(200).json({
            success: true,
            data: post
        });

        // ── Log CLICK ──────────────────────────────────────────
        if (req.user?.id) {
            setImmediate(() => {
                feedEventService.logEvent({
                    userId: req.user.id,
                    type: 'CLICK',
                    adId: id,
                    categorySlug: post.categoryId ?? null,
                    source: req.query.source ?? 'direct',
                }).catch(() => { })
            })
        }
    });

    getMany = catchAsync(async (req, res, next) => {
        const posts = await postService.getMany();

        if (posts.length === 0) {
            return next(new AppError("Aucune annonce trouvée", 400));
        }

        res.status(200).json({
            success: true,
            data: posts
        });
    });

    userReactions = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { page, limit } = req.query;

        const result = await postService.userReactions(userId, page, limit);

        if (!result.success) {
            return next(new AppError("Aucune réaction collecté", 400));
        }

        res.status(200).json({
            success: true,
            data: {
                reactions: result.reactions,
                pagination: result.pagination
            }
        });
    });

    userPosts = catchAsync(async (req, res, next) => {
        const userId = req.params.userId;
        const { page = 1, limit = 20, status, search } = req.query;

        const result = await postService.userPosts(userId, {
            page: parseInt(page),
            limit: parseInt(limit),
            status,
            search
        });

        res.json({ success: true, data: result });
    });

    reactions = catchAsync(async (req, res, next) => {
        const { postId } = req.params;
        const userId = req.user.id;

        const result = await postService.reactions(userId, postId);

        if (!result.success) {
            return next(new AppError("Aucune réaction", 400));
        }

        res.status(200).json({
            success: true,
            data: {
                counts: {
                    like: result.counts.like,
                    love: result.counts.love,
                    total: result.counts.total
                },
                userReaction: result.reactions
            }
        })
    });

    create = catchAsync(async (req, res, next) => {
        try {
            const userId = req.user.id;
            const result = await postService.create(userId, req.body);
            if (!result) return next(new AppError("Impossible de créer l'annonce", 400));

            // Code HTTP selon le statut de modération
            const statusCode = {
                APPROVED: 201,
                PENDING: 202,
                REJECTED: 422,
            }[result.status] ?? 201

            res.status(statusCode).json({ success: true, data: result });
        } catch (error) {
            if (error.message.includes('limite')) {
                return next(new AppError(error.message, 429));
            }
            return next(error);
        }
    });

    view = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;

        const result = await postService.view(postId, userId);

        if (!result.success) {
            return next(new AppError("Echec de l'ajout des vues", 400));
        }

        res.status(200).json({
            success: true,
            message: "Nombre de vues mis à jour"
        });
    });

    saveStatus = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;
        const saved = await postService.saveStatus(postId, userId);
        res.json({ success: true, data: { saved: !!saved } });
    });

    save = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;

        const result = await postService.save(postId, userId, req);

        if (!result.success) {
            return next(new AppError("Echec de l'ajout des vues", 400));
        }

        res.status(200).json({
            success: true,
            data: { saved: result.saved, count: result.count },
            message: result.action === 'added' ? 'Annonce sauvegardée' : 'Annonce retirée des sauvegardes'
        });
    });

    react = catchAsync(async (req, res, next) => {
        const { postId } = req.params;
        const { type: reactionType } = req.body;
        const userId = req.user.id;

        const result = await postService.react(postId, userId, reactionType, req);

        if (!result.success) {
            return next(new AppError("Aucune réaction enregistrée", 400));
        }

        res.status(200).json({
            success: true,
            data: result.data
        });

        // ── Log LIKE | LOVE | UNLIKE ───────────────────────────
        setImmediate(() => {
            // userReaction = null → unlike, sinon c'est le type de réaction
            const eventType = result.data.userReaction ?? 'UNLIKE'

            feedEventService.logEvent({
                userId,
                type: eventType,       // 'LIKE' | 'LOVE' | 'UNLIKE'
                adId: postId,
                categorySlug: result.data.categorySlug ?? null,
                source: 'feed',
            }).catch(() => { })
        })
    });

    shareStatus = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;
        const shared = await postService.shareStatus(postId, userId);
        res.json({ success: true, data: { shared: !!shared } });
    });

    share = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;

        const result = await postService.share(postId, userId, req);

        if (!result.success) {
            return next(new AppError("Echec de l'ajout des vues", 400));
        }

        res.status(200).json({
            success: true,
            message: "Nombre de vues mis à jour",
            data: {
                shareCount: result.shareCount,
                previousCount: result.previousCount
            }
        });
    });

    click = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;

        const result = await postService.click(postId, userId);

        if (!result.success) {
            return next(new AppError("Aucun click enregistré", 400));
        }

        res.status(200).json({
            success: true,
            data: {
                clickCount: result.clickCount,
                uniqueClickers: result.uniqueClickers,
                hasClicked: true,
                action: result.clickAction,
                previousCount: result.initialClickCount
            }
        })
    });

    repost = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;
        const { optionId, comment } = req.body;

        const result = optionId === 2
            ? await postService.repostWithStory({ adId: postId, userId })
            : await postService.repost({ adId: postId, userId, comment })

        res.status(201).json({
            success: true,
            data: result
        })

        // ── Log REPOST ─────────────────────────────────────────
        setImmediate(() => {
            feedEventService.logEvent({
                userId,
                type: 'REPOST',
                adId: postId,
                source: 'feed',
            }).catch(() => { })
        })
    });

    undoRepost = catchAsync(async (req, res, next) => { });

    delete = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId } = req.params;

        const result = await postService.delete(postId, userId);

        if (!result.success) {
            return next(new AppError("Echec de suppression", 400));
        }

        res.status(200).json({
            success: true,
            message: "L'annonce a été désactivée"
        })
    });

    related = catchAsync(async (req, res, next) => {
        const { postId } = req.params;

        if (!postId) {
            return next(new AppError("ID de l'annonce manquant", 400));
        }

        const result = await postService.related(postId);

        if (!result.success) {
            return next(new AppError("Aucune annonce trouvée", 400));
        }

        res.status(200).json({
            success: true,
            data: result.data
        })
    });

    trackMetric = catchAsync(async (req, res, next) => {
        const userId = req.user.id
        const { postId } = req.params
        const {
            metricType,
            userAgent,
            timestamp,
            // Données additionnelles optionnelles envoyées par PostCard
            clickType,
            element,
            position,
            duration,    // secondes passées (pour time_spent)
            source,
        } = req.body

        // Répondre immédiatement — le tracking ne doit pas ralentir l'UI
        res.status(200).json({ success: true });

        // ─── Mapping metricType frontend → EventType Prisma ──────────
        const METRIC_TYPE_MAP = {
            view: 'VIEW',
            click: 'CLICK',
            time_spent: 'VIEW',   // time_spent enrichit VIEW avec la durée
        }

        // ── Log dans UserEvent (non bloquant) ──────────────────────
        const eventType = METRIC_TYPE_MAP[metricType]
        if (!eventType) return  // Type inconnu → ignorer silencieusement

        setImmediate(() => {
            feedEventService.logEvent({
                userId,
                type: eventType,
                adId: postId,
                duration: metricType === 'time_spent' ? Number(duration) || null : null,
                source: source ?? 'feed',
            }).catch(() => { })
        })
    });

    getAdsByCategory = catchAsync(async (req, res, next) => {
        const { categoryId } = req.params;

        if (!categoryId) {
            return next(new AppError("ID de la catégorie manquant", 400));
        }

        const result = await postService.getAdsByCategory(categoryId);

        if (!result) {
            return next(new AppError("Aucune annonce trouvée", 400));
        }

        res.status(200).json({
            success: true,
            data: result
        })
    });

    getAdsByUserId = catchAsync(async (req, res, next) => {
        const { userId } = req.params;

        if (!userId) {
            return next(new AppError("ID de l'utilisateur manquant", 400));
        }

        const result = await postService.getAdsByUserId(userId);

        if (!result) {
            return next(new AppError("Aucune annonce trouvée", 400));
        }

        res.status(200).json({
            success: true,
            data: result
        })
    });
};

module.exports = new PostController();