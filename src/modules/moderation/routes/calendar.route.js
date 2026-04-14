const express = require('express');
const { authenticate, authorize } = require('../../../middlewares/auth');
const calendarController = require('../controllers/calendar.controller');

const router = express.Router();

router.get('/stats', authenticate, authorize, calendarController.stats);
router.post('/events', authenticate, authorize, calendarController.createEvent);


module.exports = router;