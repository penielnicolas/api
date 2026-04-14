const express = require('express');
const brandsRouter = require('./brands.route');
// const modelsRouter = require('./models.route');
// const generationsRouter = require('./generations.route');
const categoryRouter = require('./category.route');
const formSchemaRouter = require('./form-schema.route');

const router = express.Router();
router.use('/brands', brandsRouter);
// router.use('/models', modelsRouter);
// router.use('/generations', generationsRouter);
router.use('/categories', categoryRouter);
router.use('/form-schema', formSchemaRouter);

module.exports = router;