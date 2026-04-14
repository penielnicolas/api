const express = require('express');

const router = express.Router();
const autoCategoryController = require('../controllers/category.controller');

router.get('/', autoCategoryController.getCategories);

module.exports = router;