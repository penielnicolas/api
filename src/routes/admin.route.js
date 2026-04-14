const express = require('express');
const { authorizeAdmin, authorizeSuperAdmin } = require('../middlewares/auth');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.get('/admin',
    authorizeAdmin,
    authorizeSuperAdmin,
    adminController.getDashboard
);

module.exports = router;