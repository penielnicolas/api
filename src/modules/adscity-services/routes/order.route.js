const express = require('express');
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../../../middlewares/auth');
const { upload, handleUploadErrors } = require('../../../utils/upload');

const router = express.Router();

router.post(
    '/create',
    authenticate,
    upload.single('file'),  
    handleUploadErrors,
    orderController.create
);

module.exports = router;