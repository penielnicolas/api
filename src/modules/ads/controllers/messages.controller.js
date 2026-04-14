const { AppError } = require('../../../utils/app-error');
const { catchAsync } = require('../../../utils/catch-async');
const feedEventService = require('../../account/services/feed-event.service');
const userService = require('../../account/services/user.service');
const messageService = require('../services/messages.service');

class MessageController {
    // GET /conversations
    getConversations = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const conversations = await messageService.getConversations(userId);
        res.json({ success: true, data: conversations });
    });

    // GET /:conversationId
    getMessages = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { page = 1, limit = 20 } = req.query;
        const messages = await messageService.getMessages(userId, conversationId, { page, limit });
        res.json({ success: true, data: messages });
    });

    // POST /conversations/init
    initiateConversation = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { otherUserId, postId } = req.body;
        if (!otherUserId) {
            return next(new AppError('Paramètres manquants', 400));
        }
        const conversation = await messageService.initiateConversation(userId, otherUserId, postId, req);
        res.status(201).json({ success: true, data: conversation });

        // ── Log MESSAGE ────────────────────────────────────────
        setImmediate(() => {
            feedEventService.logEvent({
                userId,
                type: 'MESSAGE',
                adId: postId ?? null,
                sellerId: otherUserId ?? null,
                categorySlug: conversation.post.categoryId ?? null,
                source: 'direct',
            }).catch(() => { })
        })
    });

    // POST /:conversationId
    sendMessage = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { content } = req.body;
        if (!content) {
            return next(new AppError('Message vide', 400));
        }
        const message = await messageService.sendMessage(userId, conversationId, content);
        res.status(201).json({ success: true, data: message });
    });
}

module.exports = new MessageController();