const express = require('express');
const { csrfDebug } = require('../../../middlewares/csrf');
const { authenticate } = require('../../../middlewares/auth');
const securityController = require('../../../controllers/v1/security/security.controller');

const router = express.Router();

// Debug temporaire
router.use(csrfDebug);

// Routes protégées par CSRF
router.post(
    '/verify-password',
    authenticate,
    securityController.verifyPassword
);

router.post(
    '/verify-otp',
    authenticate,
    securityController.verifyOtp
);

router.post(
    '/send-email-otp',
    authenticate,
    securityController.sendOtpToEmail
);

router.post(
    '/send-sms-otp',
    authenticate,
    securityController.sendOtpToEmail
);

router.get(
    '/checkup', 
    authenticate, 
    securityController.getSecurityCheckup
);

module.exports = router;