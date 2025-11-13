const express = require('express');
const { requireRole } = require('../../../middlewares/auth');
const adminController = require('../../../controllers/v1/admin/admin.controller');

const router = express.Router();

router.get('/admin',
    requireRole(['SUPER_ADMIN', 'ADMIN']),
    adminController.getDashboard
);

module.exports = router;