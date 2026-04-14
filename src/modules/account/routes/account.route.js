const express = require('express');
const userRouter = require('./user.route');
const activityRouter = require('./activity.route');
const pushRouter = require('./push.route');
const walletRouter = require('./wallet.route');

const router = express.Router();

router.use('/users', userRouter);
router.use('/activity', activityRouter);
router.use('/push', pushRouter);
router.use('/wallet', walletRouter);

module.exports = router;