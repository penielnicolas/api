const express = require('express');
const pushController = require('../modules/account/controllers/push.controller');
const { authenticate } = require('../middlewares/auth');
const { validateCsrfToken } = require('../middlewares/csrf');
const router = express.Router();

router.post(
    '/subscriptions',
    authenticate,
    validateCsrfToken,
    pushController.saveSubscription
);

router.delete(
    '/subscriptions/:userId', 
    authenticate, 
    validateCsrfToken,
    pushController.deleteSubscription
);

router.post(
    '/subscriptions/verify',
    authenticate,
    validateCsrfToken,
    pushController.verifySubscription
);

router.post(
    '/send',
    authenticate,
    validateCsrfToken,
    pushController.sendNotification
);

module.exports = router;