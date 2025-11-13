const express = require('express');
const authRoute = require('../../routes/v1/auth/auth.route');
const securityRoute = require('../../routes/v1/security/security.route');
const sessionsRoute = require('../../routes/v1/session/session.route');
const router = express.Router();

router.use('/', authRoute);
router.use('/security', securityRoute);
router.use('/sessions', sessionsRoute);

module.exports = router;