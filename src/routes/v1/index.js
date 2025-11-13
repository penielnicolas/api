const express = require('express');
const categoryRoute = require('./category/category.route');
const formSchemaRoute = require('./form-schema/form-schema.route');
const suggestionsRoute = require('./suggestion/suggestion.route');
const router = express.Router();

router.use('/categories', categoryRoute);
router.use('/form-schema', formSchemaRoute);
router.use('/suggestions', suggestionsRoute);

module.exports = router;