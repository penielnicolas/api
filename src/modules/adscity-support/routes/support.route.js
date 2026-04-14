const express = require('express');
const sectionsRouter = require('./sections.route');
const topicsRouter = require('./topics.route');
const articlesRouter = require('./articles.route');


const router = express.Router();

// Toutes les routes support sont publiques sauf feedback
router.use('/sections', sectionsRouter);
router.use('/topics', topicsRouter);
router.use('/articles', articlesRouter);

module.exports = router;