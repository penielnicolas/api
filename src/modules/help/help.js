const express = require('express');
const helpRoute = require('../../routes/v1/help/help.route');
const router = express.Router();

router.use('/', helpRoute);

module.exports = router;