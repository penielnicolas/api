const express = require('express');
const plansController = require('../controllers/plans.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');

const router = express.Router();

router.get('/', plansController.getAllPlans);
router.get('/:slug', plansController.getPlanBySlug);

router.use(authenticate);
router.get('/user/quotas', plansController.getUserQuotas);
router.post('/subscribe', validateCsrfToken, plansController.createSubscription);
router.get('/active/:userId', plansController.getActiveSubscription);

module.exports = router;