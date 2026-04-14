const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const supportController = require('../controllers/support.controller');

const router = express.Router();

router.use(authenticate);
router.use(authorize);

router.get('/drafts', supportController.drafts);
router.get('/tickets', supportController.tickets);
router.get('/articles/get', supportController.getArticles);
router.get('/categories', supportController.getCategories);
router.post('/articles/new', supportController.create);
router.get('/articles/:id', supportController.getArticleById);
router.put('/articles/:id', supportController.update);
router.post('/articles/:id/publish', supportController.publish);
router.get('/stats', supportController.stats);

module.exports = router;