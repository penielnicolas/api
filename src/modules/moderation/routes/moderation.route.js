const express = require('express');
const statsRouter = require('./stats.route');
const adsRouter = require('./ads.route');
const usersRouter = require('./users.route');
const calendarRouter = require('./calendar.route');
const supportRouter = require('./support.route');
const systemRouter = require('./system.route');

const router = express.Router();

router.use('/stats', statsRouter);
router.use('/ads', adsRouter);
router.use('/users', usersRouter);
router.use('/calendar', calendarRouter);
router.use('/support', supportRouter);
router.use('/system', systemRouter);

module.exports = router;