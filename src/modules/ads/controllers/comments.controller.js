const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const feedEventService = require("../../account/services/feed-event.service");
const commentsService = require("../services/comments.service");

class CommentsController {
    getCommentsByPost = catchAsync(async (req, res, next) => {
        const { postId } = req.params;
        if (!postId) return next(new AppError("ID de l'annonce manquant", 400));
        const comments = await commentsService.getCommentsByPost(postId);
        res.json({ success: true, data: comments });
    });

    createComment = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { postId, content, parentId } = req.body;
        console.log(req.body)
        if (!postId || !content) return next(new AppError("Paramètres manquants", 400));
        const comment = await commentsService.createComment(userId, postId, content, parentId, req);
        res.status(201).json({ success: true, data: comment });

        // ── Log MESSAGE ────────────────────────────────────────
        setImmediate(() => {
            feedEventService.logEvent({
                userId,
                type: 'COMMENT',
                adId: postId,
                sellerId: null,
                categorySlug:  null,
                source: 'direct',
            }).catch(() => { })
        })
    });
};

module.exports = new CommentsController();