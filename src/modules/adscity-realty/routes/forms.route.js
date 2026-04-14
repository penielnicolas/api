const express = require('express');
const formsController = require('../controllers/forms.controller');
const router = express.Router();

// router.get('/:slug', formsController.getFieldsBySlug);
router.get('/:postType/:realEstateType', formsController.getForm);
router.get('/', formsController.getFormByKey);

module.exports = router;