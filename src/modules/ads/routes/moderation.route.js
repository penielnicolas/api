const express = require('express');
const userRoutes = require('./user.route');
const activityRoutes = require('./activity.route');

const router = express.Router();

router.use('/posts', userRoutes);
router.use('/moderation', userRoutes);
router.use('/recommendation', activityRoutes);

module.exports = router;