const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const usersController = require('../controllers/users.controller');

const router = express.Router();

router.get('/', authenticate, authorize, usersController.getUsers);
router.get('/reported', authenticate, authorize, usersController.reported);
router.get('/:id/suspend', authenticate, authorize, usersController.suspend);
router.post('/:id/ban', authenticate, authorize, usersController.ban);
router.get('/stats', authenticate, authorize, usersController.stats);

module.exports = router;