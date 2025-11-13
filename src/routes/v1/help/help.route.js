const express = require('express');

const router = express.Router();
const helpController = require('../../../controllers/v1/help/help.controller');

router.get('/sections', helpController.getSections);
router.get('/sections/:slug', helpController.getSectionBySlug);
router.get('/articles/:slug', helpController.getArticle);
router.get('/topics/:slug/articles', helpController.getTopicArticles);
router.get('/search', helpController.searchArticles);
router.post('/articles/:articleId/feedback', helpController.sendFeedback);

module.exports = router;