const express = require('express');
const categoryRouter = require('./category.route');
const postsRouter = require('./posts.route');
const router = express.Router();

router.use('/categories', categoryRouter);
router.use('/posts', postsRouter);

module.exports = router;