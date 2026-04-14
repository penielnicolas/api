const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const statusesController = require('../controllers/statuses.controller');
const router = express.Router();

/*      PUBLIC ROUTES    */
router.get('/', statusesController.getStatuses);

/*      PRIVATE ROUTES    */
router.get('/my', authenticate, statusesController.myStatuses);
router.get('/active', authenticate, statusesController.myActiveStatuses);
router.get('/expired', authenticate, statusesController.myExpiredStatuses);

module.exports = router;