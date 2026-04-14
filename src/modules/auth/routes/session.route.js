const express = require('express');
const sessionController = require('../controllers/session.controller');
const { authenticate } = require('../../../middlewares/auth');
const router = express.Router();

router.get('/', authenticate, sessionController.getSessions);
router.get('/:sessionId', authenticate, sessionController.getSessionById);
router.delete('/:sessionId', authenticate, sessionController.revokeSessionById);
router.delete('/', authenticate, sessionController.revokeOtherSessions);

module.exports = router;