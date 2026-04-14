const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const chatbotController = require('../controllers//chatbot.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');

const router = express.Router();

router.use(authenticate);
router.get('/message', validateCsrfToken, chatbotController.sendMessage);
router.post('/history', chatbotController.getHistory);



module.exports = router;