const express = require('express');
const cinetpayController = require('../controllers/cinetpay.controller');
const mobilemoneyController = require('../controllers/mobilemoney.controller');
const router = express.Router();

router.post('/cinetpay', express.raw({ type: 'application/json' }), cinetpayController.handleWebhook);
router.post('/mtn', express.raw({ type: 'application/json' }), mobilemoneyController.mtnWebhook);
router.post('/moov', express.json(), mobilemoneyController.moovWebhook);
router.post('/orange', express.json(), mobilemoneyController.orangeWebhook);

module.exports = router;