const express = require('express');
const multer = require('multer');
const { authenticate } = require('../../../middlewares/auth');
const cdnController = require('../../../controllers/v1/cdn/cdn.controller');

const router = express.Router();

// Configuration Multer pour upload temporaire
const upload = multer({
    dest: 'tmp/uploads/',
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB max
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Type de fichier non autorisé'), false);
        }
    }
});

router.post(
    '/generate-signed-url',
    authenticate,
    cdnController.generateSignedUrl
);

router.post(
    '/upload',
    authenticate,
    upload.single('file'),
    cdnController
);

router.get(
    '/files/:fileKey',
    authenticate,
    cdnController.getFileKey
);

router.delete(
    '/files/:fileKey',
    authenticate,
    cdnController.deleteFileByKey
)

router.get(
    '/storage/usage',
    authenticate, 
    cdnController.getStorageUsage
)

module.exports = router;