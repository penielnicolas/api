const express = require('express');
const activityController = require('../controllers/activity.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');

const router = express.Router();

router.get(
    '/get',
    authenticate,
    activityController.get
);

router.post(
    '/track', 
    authenticate,
    validateCsrfToken,
    activityController.track
);

router.delete(
    '/:activityId/delete', 
    authenticate,
    activityController.delete
);

router.delete(
    '/clear', 
    authenticate,
    activityController.clear
);

router.get(
    '/export', 
    authenticate,
    activityController.export
);

router.get(
    '/export-all', 
    authenticate,
    validateCsrfToken,
    activityController.exportAll
);


module.exports = router;