const express = require('express');
const authController = require('../controllers/auth.controller');
const authValidation = require('../validations/auth.validation');
const sessionRoutes = require('./session.route');
const securityRoutes = require('./security.route');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const { authLimiter } = require('../../../middlewares/rate-limit');
const router = express.Router();

router.use('/sessions', sessionRoutes);
router.use('/security', securityRoutes);

router.post('/create-user', authLimiter, validateCsrfToken, authValidation.createUser, authController.createUser);
router.post('/signin', authLimiter, validateCsrfToken, authController.signinWithEmailOrPhone);
router.post('/forgot-password', authLimiter, validateCsrfToken, authValidation.forgotPassword, authController.forgotPassword);
router.post('/email-code/verify', validateCsrfToken, authController.verifyEmailOTPCode);
router.post('/phone-code/verify', validateCsrfToken, authController.verifyPhoneOTPCode);
router.post('/otp-code/send', validateCsrfToken, authController.sendPhoneOTPCode);
router.post('/email-token/verify', validateCsrfToken, authController.verifyEmailWithToken);
router.post('/recovery/send-code', validateCsrfToken, authController.sendRecoveryCode);
router.post('/recovery/verify-code', validateCsrfToken, authController.verifyRecoveryCode);
router.get('/verify-email', authController.verifyEmail);

router.use(authenticate);

router.get('/whoami', authValidation.whoami, authController.whoami);
router.post('/signout', authValidation.signOut, authController.signOut);

module.exports = router;