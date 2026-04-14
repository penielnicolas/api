const express = require('express');
const postRouter = require('./post.route');
const storyRouter = require('./story.route');
const statsRouter = require('./stats.route');
const searchRouter = require('./search.route');
const statusRouter = require('./statuses.route');
const messageRouter = require('./messages.route');
const categoryRouter = require('./category.route');
const suggestionRouter = require('./suggestion.route');
const formSchemaRouter = require('./form-schema.route');
// const moderationRoutes = require('./moderation.route');
const plansRouter = require('./plans.route');
const packsRouter = require('./packs.route');
const storesRouter = require('./stores.route');
const portfoliosRouter = require('./portfolios.route');
const commentRouter = require('./comments.route');
const escrowRouter = require('./escrow.route');
const dashboardRouter = require('./dashboard.route');
const notificationsRouter = require('./notifications.route');
const chatbotRouter = require('./chatbot.route');

const router = express.Router();

router.use('/posts', postRouter);
router.use('/stories', storyRouter);
router.use('/stats', statsRouter);
router.use('/search', searchRouter);
router.use('/statuses', statusRouter);
router.use('/messages', messageRouter);
router.use('/comments', commentRouter);
router.use('/escrow', escrowRouter);

router.use('/dashboard', dashboardRouter);

// router.use('/moderation', moderationRoutes);
router.use('/plans', plansRouter);
router.use('/packs', packsRouter);
router.use('/stores', storesRouter);
router.use('/portfolios', portfoliosRouter);
router.use('/categories', categoryRouter);
router.use('/suggestions', suggestionRouter);
router.use('/form-schema', formSchemaRouter);
router.use('/notifications', notificationsRouter);

// CHAT BOT - ADY
router.use('/chat', chatbotRouter);


module.exports = router;