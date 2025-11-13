const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const adsController = require('../../../controllers/v1/ads/ads.controller');
const { csrfDebug, validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

// Debug temporaire
router.use(csrfDebug);

router.get('/', adsController.getAds);
router.get('/:postId', adsController.getPostById);

router.post(
    '/create', 
    authenticate, 
    validateCsrfToken,
    adsController.createAdPost
);

router.delete(
    '/:postId/delete',
    authenticate,
    adsController.deleteAdById
);

router.post(
    '/image/upload', 
    authenticate, 
    adsController.uploadFile
);

router.post(
    '/:postId/metrics',
    authenticate,
    adsController.trackMetric
);

module.exports = router;