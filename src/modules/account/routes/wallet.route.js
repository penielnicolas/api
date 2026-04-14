const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const walletController = require('../controllers/wallet.controller');
const router = express.Router();

router.use(authenticate);

router.get('/', walletController.getWallet);

router.post('/setup-pin', walletController.setupPin);

router.post('/verify-pin', walletController.verifyPin);

router.post("/deposit", walletController.deposit);

// Retrait
router.post("/withdraw", walletController.withdraw);

module.exports = router;