const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const storesController = require('../controllers/stores.controller');
const upload = require('../../uploads/upload.middleware');

const router = express.Router();

router.get('/', storesController.getStores);
router.get('/:slug', storesController.getStoreBySlug);

router.use(authenticate);
router.get('/user', storesController.checkHasUserStore);
router.get('/user/:userId', storesController.getUserStore); 
router.post('/create', upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), storesController.create);
router.post('/follow', storesController.follow);

module.exports = router;