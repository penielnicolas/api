const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const partnerMarketController = require('../controllers/partner.market.controller');
const router = express.Router();

router.get(
    '/me/categories', 
    authenticate, 
    partnerMarketController.getMyStoreCategories
);



module.exports = router;