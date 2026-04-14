const express = require('express');
const categoryController = require('../controllers/category.controller');
const router = express.Router();

router.get('/', categoryController.getCategories);
router.get('/:slug', categoryController.getCategoryBySlug);
router.get('/:id/fields', categoryController.getCategoryFields);
router.get('/image/:imageName', categoryController.getCategoryByImageName);
router.get('/subcategory/:subcategory', categoryController.getSubcategoryBySlug);
router.get('/:categoryId/subcategories/:subcategoryId', categoryController.getSubcategoryById);
router.get('/:categoryId/:subcategorySlug/names', categoryController.getCategoryAndSubcategoryNames);

module.exports = router;