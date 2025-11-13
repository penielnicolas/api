const express = require('express');
const walletController = require('../../../controllers/v1/wallet/wallet.controller');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

router.get(
    '/', 
    authenticate, 
    walletController.getWallet
);

router.get(
    '/transactions', 
    authenticate, 
    walletController.getWalletTransactions
);

router.get(
    '/payout-methods', 
    authenticate, 
    walletController.getWalletPayoutMethod
);

module.exports = router;