const express = require('express');
const router = express.Router();
const onboardingRouter = require('./onboarding.route');
const productsRouter = require('./products.route');
const storesRouter = require('./stores.route');

router.use('/onboarding', onboardingRouter);
router.use('/products', productsRouter);
router.use('/stores', storesRouter);


module.exports = router;