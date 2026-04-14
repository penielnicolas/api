const express = require('express');
const router = express.Router();
const packsController = require('../controllers/packs.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');

router.use(authenticate);

router.get('/', packsController.getAllPacks);
router.get('/ad/:adId', packsController.getAdPacks);
router.post('/purchase', validateCsrfToken, packsController.purchasePack);

module.exports = router;