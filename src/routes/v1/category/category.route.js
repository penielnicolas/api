const express = require('express');
const categoryController = require('../../../controllers/v1/category/category.controller');
const router = express.Router();

router.get('/', categoryController.getCategories);
router.get('/:slug', categoryController.getCategoryBySlug);
router.get('/:id/fields', categoryController.getCategoryFields);
router.get('/image/:imageName', categoryController.getCategoryByImageName);
router.get('/subcategory/:subcatSlug', categoryController.getSubcategoryBySlug);
router.get('/:categoryId/subcategories/:subcategoryId', categoryController.getSubcategoryById);
router.get('/:categorySlug/:subcategorySlug/names', categoryController.getCategoryAndSubcategoryNames);

module.exports = router;