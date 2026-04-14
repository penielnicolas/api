const { catchAsync } = require("../../../utils/catch-async");
const chatbotService = require("../services/chatbot.service");

class ChatbotController {
    sendMessage = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
         const { message, conversationId } = req.body;
        if (!message) throw new Error('Message vide');
        const result = await chatbotService.sendMessage(userId, message, conversationId);
        res.json({ success: true, data: result });
    });

    getHistory = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const history = await chatbotService.getHistory(userId);
        res.json({ success: true, data: history });
    });
};

module.exports = new ChatbotController();