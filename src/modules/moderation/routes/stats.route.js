const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const statsController = require('../controllers/stats.controller');

const router = express.Router();

router.get('/', authenticate, authorize, statsController.getStats);
router.get('/dashboard', authenticate, authorize, statsController.getDashboard);

module.exports = router;