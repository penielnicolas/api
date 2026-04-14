const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const searchController = require('../controllers/search.controller');
const router = express.Router();

router.get('/preview', searchController.getPreviewResults);
router.get(
    '/ads/query',
    searchController.getAdvancedSearch
);

router.get(
    '/suggestions',
    searchController.getSearchSuggestions
);

router.use(authenticate);

router.get('/global',  searchController.performGlobalSearch);
router.get('/history', searchController.getSearchHistory);
router.post('/history', searchController.saveSearchHistory);
router.delete( '/history/item', searchController.removeSearchHistoryItem);
router.delete('/history', searchController.clearSearchHistory);

module.exports = router;