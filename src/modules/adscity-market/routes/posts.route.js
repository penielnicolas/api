const express = require('express');
const postsController = require('..//controllers/posts.controller');
const router = express.Router();

router.get('/', postsController.get);
router.get('/:id', postsController.getById);

module.exports = router;