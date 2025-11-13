const express = require('express');
const { csrfDebug, validateCsrfToken } = require('../../../middlewares/csrf');
const { rateLimiter } = require('../../../middlewares/rate-limit');
const { validateSchema } = require('../../../middlewares/validation');
const { signinSchema, signupSchema } = require('../../../utils/validators');
const authController = require('../../../controllers/v1/auth/auth.controller');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

// Debug temporaire
router.use(csrfDebug);

// Routes protégées par CSRF
router.post(
    '/create-user',
    validateCsrfToken,
    rateLimiter,
    validateSchema(signupSchema),
    authController.createUser
);
router.post(
    '/signin',
    validateCsrfToken,
    rateLimiter,
    validateSchema(signinSchema),
    authController.signinWithEmailOrPhone
);
router.post(
    '/forgot-password',
    validateCsrfToken,
    rateLimiter,
    authController.forgotPassword
);
router.post('/email-code/verify', validateCsrfToken, authController.verifyEmailOTPCode);
router.post('/phone-code/verify', validateCsrfToken, authController.verifyPhoneOTPCode);
router.post('/otp-code/send', validateCsrfToken, authController.sendPhoneOTPCode);

router.post(
    '/email-token/verify', 
    validateCsrfToken, 
    authController.verifyEmailWithToken
);

// Routes sans CSRF (GET)
router.get(
    '/whoami',
    authenticate,
    authController.whoami
);

router.post(
    '/signout',
    authenticate,
    authController.signOut
);

module.exports = router;