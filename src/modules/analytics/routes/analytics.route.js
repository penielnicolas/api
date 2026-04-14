const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const router = express.Router();

router.get('/get-data', analyticsController.getData);
router.post('/event/track', analyticsController.collectEvent);

router.post('/post/view', analyticsController.viewPost);
router.post('/post/click', analyticsController.clickPost);

module.exports = router;