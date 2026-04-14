const express = require('express');
const locationsController = require('../controllers/locations.controller');

const router = express.Router();

// ROUTES PUBLIQUES
router.get('/countries', locationsController.getCounties);
router.get('/countries/:countryCode', locationsController.getCitiesByCountry);

module.exports = router;