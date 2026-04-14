const express = require('express');
const supportController = require('../controllers/support.controller');

const router = express.Router();

router.get('/', supportController.getSections);
router.get('/:slug', supportController.getSectionBySlug);

module.exports = router;