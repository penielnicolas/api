const express = require('express');
const walletRoutes = require('./wallet.route');
const assurTransactionRoutes = require('./assur-transaction.route');
const webhookRoutes = require('./webhooks.route');
const subscriptionRoutes = require('./subscription.route');
const router = express.Router();

router.use('/wallet', walletRoutes);
router.use('/assur-transaction', assurTransactionRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/subscriptions', subscriptionRoutes);

module.exports = router;