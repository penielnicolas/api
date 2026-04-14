const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(authenticate);
router.get('/overview', dashboardController.overview);

module.exports = router;