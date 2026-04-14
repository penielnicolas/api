const express = require('express');
const searchRouter = require('../routes/search.route');
const router = express.Router();

router.use('/search', searchRouter);

module.exports = router;