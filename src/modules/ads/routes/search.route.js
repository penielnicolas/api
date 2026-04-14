const express = require('express');
const searchController = require('../controllers/search.controller');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

router.get('/suggestions', searchController.getSuggestions);
router.get('/', searchController.search);
router.get('/people',  searchController.searchPeople);

router.use(authenticate); // Toutes les routes suivantes nécessitent une authentification
router.get('/stories', searchController.searchStories);


module.exports = router;