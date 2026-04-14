const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const portfoliosController = require('../controllers/portfolios.controller');
const upload = require('../../uploads/upload.middleware');

const router = express.Router();

router.get('/', portfoliosController.getPortfolios);

router.use(authenticate);
router.get('/user/:userId', portfoliosController.getUserPortfolio);
router.post('/create', upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), portfoliosController.create);

module.exports = router;