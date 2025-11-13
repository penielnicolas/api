const express = require('express');
const adminRoute = require('../../routes/v1/admin/admin.route');

const router = express.Router();

router.use('/', adminRoute);

module.exports = router;