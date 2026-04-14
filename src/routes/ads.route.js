const express = require('express');
const { authenticate } = require('../middlewares/auth');
const adsController = require('../controllers/ads.controller');
const { csrfDebug, validateCsrfToken } = require('../middlewares/csrf');
const router = express.Router();

// Debug temporaire
router.use(csrfDebug);

router.get(
    '/posts/:postId/reactions',
    authenticate,
    adsController.getAdReactions
);

router.get(
    '/user/reactions',
    authenticate,
    adsController.getUserReactions
);

router.get('/posts', adsController.getAds);
router.get('/posts/:postId', adsController.getPostById);
router.get(
    '/posts/:postId/related',
    adsController.getRelatedAdsByPostId
);

router.post(
    '/posts/create',
    authenticate,
    validateCsrfToken,
    adsController.createAdPost
);

router.post(
    '/posts/:postId/react',
    authenticate,
    validateCsrfToken,
    adsController.reactToAd
);

router.post(
    '/posts/:postId/view',
    authenticate,
    validateCsrfToken,
    adsController.incrementPostViews
);

router.post(
    '/posts/:postId/share',
    authenticate,
    validateCsrfToken,
    adsController.incrementPostShares
);

router.post(
    '/posts/:postId/clicks',
    authenticate,
    validateCsrfToken,
    adsController.incrementPostClicks
);

router.delete(
    '/posts/:postId/delete',
    authenticate,
    adsController.deleteAdById
);


router.post(
    '/posts/:postId/metrics',
    authenticate,
    adsController.trackMetric
);

router.use('/categories', require('./categories.route'));
router.use('/form-schema', require('./form-schema.route'));
router.use('/suggestions', require('./suggestions.route'));
router.use('/statuses', require('./statuses.route'));

module.exports = router;