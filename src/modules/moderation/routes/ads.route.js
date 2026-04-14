const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const adsController = require('../controllers/ads.controller');

const router = express.Router();

router.use(authenticate);
router.use(authorize);

router.get('/', adsController.getAds);
router.get('/pending', adsController.pending);
router.post('/:id/approve', adsController.approve);
router.post('/:id/reject', adsController.reject);
router.get('/stats', adsController.stats);

module.exports = router;