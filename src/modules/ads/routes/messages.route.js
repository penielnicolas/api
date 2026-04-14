const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const messageController = require('../controllers/messages.controller');
const { csrfDebug, validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

// Debug temporaire
router.use(csrfDebug);
router.use(authenticate);

router.get('/conversations', messageController.getConversations);
router.get('/:conversationId', messageController.getMessages);

router.use(validateCsrfToken);
router.post('/conversations/init', messageController.initiateConversation);
router.post('/:conversationId', messageController.sendMessage);

module.exports = router;