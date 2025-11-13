const express = require('express');

const formSchemaController = require('../../../controllers/v1/form-schema/form-schema.controller');

const router = express.Router();

router.get('/:slug', formSchemaController.getFormBySlug);

module.exports = router;