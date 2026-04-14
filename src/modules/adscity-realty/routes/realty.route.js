const express = require('express');
const categoryRouter = require('./category.route');
const postRouter = require('./post.route');
const formsRouter = require('./forms.route');

const router = express.Router();

router.use('/categories', categoryRouter);
router.use('/posts', postRouter);
router.use('/forms', formsRouter);

module.exports = router;