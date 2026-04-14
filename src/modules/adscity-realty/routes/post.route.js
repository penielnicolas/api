const express = require('express');
const postController = require('../controllers/post.controller');
const { upload } = require('../utils/upload');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

// PUBLIC ROUTES
router.get('/', postController.getFilters);

// PRIVATE ROUTES
router.post(
    '/files',
    authenticate,
    upload.array('files', 10),
    postController.uploadImages
);

module.exports = router;