const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const statsController = require('../controllers/stats.controller');

const router = express.Router();

router.use(authenticate);
router.get('/', statsController.getAdsStats);
router.get('/:adId', statsController.getAdStatsById);



module.exports = router;