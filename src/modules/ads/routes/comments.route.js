const express = require('express');
const commentsController = require('../controllers/comments.controller');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

router.get('/:postId', commentsController.getCommentsByPost);
router.use(authenticate);
router.post('/', commentsController.createComment);

module.exports = router;