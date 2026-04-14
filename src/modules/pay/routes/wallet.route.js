const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const walletController = require('../controllers/wallet.controller');
const walletSchema = require('../validations/wallet.validation');
const validate = require('../../../middlewares/validate');
const router = express.Router();

router.get(
  '/',
  authenticate,
  walletController.getWallet
);

router.post(
  '/setup-pin',
  authenticate,
  validate(walletSchema.setupPin),
  walletController.setupPin
)

router.post(
  '/verify-pin',
  authenticate,
  walletController.verifyPin
)

router.post(
  "/deposit",
  authenticate,
  validate(walletSchema.deposit),
  walletController.deposit
);

// Retrait
router.post(
  "/withdraw",
  authenticate,
  validate(walletSchema.withdraw),
  walletController.withdraw
);

router.post(
  "/escrow/block",
  authenticate,
  validate(walletSchema.escrowBlock),
  walletController.escrowBlock
);

// Libérer les fonds après transaction réussie
router.post(
  "/escrow/release",
  authenticate,
  validate(walletSchema.escrowRelease),
  walletController.escrowRelease
);
router.post(
  "/escrow/refund",
  authenticate,
  validate(walletSchema.escrowRefund),
  walletController.escrowRefund
);
router.post(
  "/pay-plan",
  authenticate,
  validate(walletSchema.payPlan),
  walletController.payPlan
);

module.exports = router;