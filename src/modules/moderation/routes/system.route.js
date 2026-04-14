const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const systemController = require('../controllers/system.controller');

const router = express.Router();

router.get('/logs', authenticate, authorize, systemController.logs);
router.get('/backup', authenticate, authorize, systemController.get);
router.post('/backup', authenticate, authorize, systemController.create);

module.exports = router;