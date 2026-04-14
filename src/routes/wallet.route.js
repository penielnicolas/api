const express = require('express');
const { authenticate } = require('../middlewares/auth');
const walletController = require('../controllers/wallet.controller');
const { validateTransaction } = require('../middlewares/validation');
const router = express.Router();

// Routes du Wallet
router.get('/', authenticate, walletController.getWallet);
router.get('/setup-pin', authenticate, walletController.setupPin);
router.get('/verify-pin', authenticate, walletController.verifyPin);


// Routes des Transactions
router.get('/transactions', authenticate, walletController.getTransactions);
router.get('/transactions/:id', authenticate, walletController.getTransactionById);
router.post('/transactions/deposit', authenticate, validateTransaction, walletController.deposit);
router.post('/transactions/withdraw', authenticate, validateTransaction, walletController.withdraw);
router.post('/transactions/transfer', authenticate, validateTransaction, walletController.transfer);

// Routes des Méthodes de Paiement
router.get('/payout-methods', authenticate, walletController.getPayoutMethods);
router.post('/payout-methods', authenticate, walletController.addPayoutMethod);
router.put('/payout-methods/:id', authenticate, walletController.updatePayoutMethod);
router.delete('/payout-methods/:id', authenticate, walletController.removePayoutMethod);
router.post('/payout-methods/:id/verify', authenticate, walletController.verifyPayoutMethod);

// Routes Admin (optionnel)
router.get('/admin/transactions', authenticate, walletController.adminGetTransactions);
router.put('/admin/transactions/:id/status', authenticate, walletController.adminUpdateTransactionStatus);

module.exports = router;