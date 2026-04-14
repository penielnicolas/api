const express = require('express');
const securityController = require('../controllers/security.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');

const router = express.Router();

// Routes protégées par CSRF
router.post(
    '/verify-password',
    authenticate,
    validateCsrfToken,
    securityController.verifyPassword
);

router.post(
    '/verify-otp',
    authenticate,
    validateCsrfToken,
    securityController.verifyOtp
);

router.post(
    '/send-email-otp',
    authenticate,
    validateCsrfToken,
    securityController.sendOtpToEmail
);

router.post(
    '/send-sms-otp',
    authenticate,
    validateCsrfToken,
    securityController.sendOtpToEmail
);

router.get(
    '/checkup', 
    authenticate, 
    securityController.getSecurityCheckup
);

module.exports = router;