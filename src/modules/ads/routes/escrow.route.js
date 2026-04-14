const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const escrowController = require('../controllers/escrow.controller');

const router = express.Router();

// ── Webhook FedaPay — SANS authenticate, AVEC raw body ───────
// Doit être déclaré avant le middleware authenticate
// car FedaPay n'envoie pas de JWT
router.post(
  '/webhook/fedapay',
  express.raw({ type: 'application/json' }),   // ← body brut pour HMAC
  escrowController.webhookFedaPay
);

router.use(authenticate);
router.post('/initiate', escrowController.initiate);
// Appelé par l'opérateur Mobile Money quand le paiement est confirmé.
// Protéger par signature HMAC en production.
router.post('/webhook/:provider', escrowController.webhook);
router.post('/:id/release', escrowController.release);
router.post('/:id/dispute', escrowController.dispute);
router.post('/:id/refund', escrowController.refund);

router.post('/:id', escrowController.getById);
router.post('/my/transactions', escrowController.myTransactions);


module.exports = router;