const express = require('express');
const categoryController = require('../controllers/category.controller');

const router = express.Router();

// ROUTES PUBLIQUES
router.get('/', categoryController.getCategories);

module.exports = router;