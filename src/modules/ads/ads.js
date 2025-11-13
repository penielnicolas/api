const express = require('express');
const adsRoute = require('../../routes/v1/ads/ads.route');
const categoryRoute = require('../../routes/v1/category/category.route');
const formSchemaRoute = require('../../routes/v1/form-schema/form-schema.route');
const suggestionsRoute = require('../../routes/v1/suggestion/suggestion.route');
const router = express.Router();

router.use('/posts', adsRoute);
router.use('/categories', categoryRoute);
router.use('/form-schema', formSchemaRoute);
router.use('/suggestions', suggestionsRoute);

module.exports = router;