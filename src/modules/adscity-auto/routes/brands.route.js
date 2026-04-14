const express = require('express');
const brandsController = require('../controllers/brands.controller');
const router = express.Router();

// 🌍 API publique (lecture)
router.get('/', brandsController.getAll);

module.exports = router;