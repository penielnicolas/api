const express = require('express');
const supportController = require('../controllers/support.controller');

const router = express.Router();

router.get('/:slug', supportController.getTopicWithArticles);

module.exports = router;