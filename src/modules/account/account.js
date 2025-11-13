const express = require('express');
const accountRoute = require('../../routes/v1/account/account.route');
const router = express.Router();

router.use('/users', accountRoute);

module.exports = router;