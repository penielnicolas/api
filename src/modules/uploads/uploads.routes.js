const router = require('express').Router();
const { authenticate } = require('../../middlewares/auth');
const { validateCsrfToken } = require('../../middlewares/csrf');
const upload = require('./upload.middleware');
const uploadsController = require('./uploads.controller');

router.use(authenticate);

// Avatar boutique (public)
router.post(
    '/store-avatar',
    // validateCsrfToken,
    upload.single('file'),
    uploadsController.uploadStoreAvatar
);

// KYC (privé)
router.post(
    '/kyc',
    // validateCsrfToken,
    upload.single('file'),
    uploadsController.uploadKyc
);

router.post(
    '/ads/images',
    upload.single('image'),
    uploadsController.uploadFile
);

module.exports = router;
