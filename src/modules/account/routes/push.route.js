const express = require('express');
const pushController = require('../controllers/push.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

router.use(authenticate);
router.use(validateCsrfToken);

// Route pour enregistrer la subscription
router.post('/subscribe', pushController.subscribe);
router.post('/verify', pushController.verify);

// Déclencher une notification manuellement (ex: test)
router.post("/notify", pushController.notify);


module.exports = router;