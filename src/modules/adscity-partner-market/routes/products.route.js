const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const productsController = require('../controllers/products.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

router.post(
    '/draft', 
    authenticate, 
    validateCsrfToken, 
    productsController.createDraft
);

router.get(
    '/form', 
    authenticate, 
    productsController.getProductForm
)

module.exports = router;