const express = require('express');
const catalogRouter = require('./catalog.route');
const orderRouter = require('./order.route')
const categoryRouter = require('./category.route');
const performerRouter = require('./performer.route');

const router = express.Router();

router.use('/categories', categoryRouter);
router.use('/orders', orderRouter);
router.use('/catalog', catalogRouter);
router.use('/performers', performerRouter);

module.exports = router;