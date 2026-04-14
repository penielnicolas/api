const express = require('express');
const subscriptionController = require('../controllers/subscription.controller');
const { authenticate } = require('../../../middlewares/auth');
const router = express.Router();

router.get('/plans', subscriptionController.getPlans);
router.get('/plans/my', authenticate, subscriptionController.my);

module.exports = router;