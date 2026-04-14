const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const onboardingController = require('../controllers/onboarding.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

router.post(
    '/draft', 
    authenticate, 
    validateCsrfToken, 
    onboardingController.createDraft
);
router.get('/draft', authenticate, onboardingController.getDraft);

router.post('/create', authenticate, onboardingController.createVendor);


module.exports = router;