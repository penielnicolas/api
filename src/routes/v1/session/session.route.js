const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const sessionController = require('../../../controllers/v1/session/session.controller');
const router = express.Router();

router.get('/', authenticate, sessionController.getSessions);
router.get('/:sessionId', authenticate, sessionController.getSessionById);
router.delete('/:sessionId', authenticate, sessionController.revokeSessionById);
router.delete('/', authenticate, sessionController.revokeOtherSessions);

module.exports = router;