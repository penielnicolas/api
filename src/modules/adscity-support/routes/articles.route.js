const express = require('express');
const supportController = require('../controllers/support.controller');
const { authenticate } = require('../../../middlewares/auth');
const feedbackController = require('../controllers/feedback.controller');

const router = express.Router();

router.get('/', supportController.searchArticles);
router.get('/:id', supportController.getArticleById);
router.post('/:id/feedback', authenticate, feedbackController.sendFeedback);

module.exports = router;