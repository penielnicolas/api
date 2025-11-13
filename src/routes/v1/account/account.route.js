const express = require('express');
const usersController = require('../../../controllers/v1/users/users.controller');
const pushRoute = require('../push/push.route');
const { authenticate } = require('../../../middlewares/auth');
const { csrfDebug, validateCsrfToken } = require('../../../middlewares/csrf');
const router = express.Router();

router.use(csrfDebug);
router.put(
    '/:userId/name/update',
    authenticate,
    validateCsrfToken,
    usersController.updateUserName
);
router.put(
    '/:userId/email/update',
    authenticate,
    validateCsrfToken,
    usersController.updateUserEmail
);
router.put(
    '/:userId/avatar/update',
    authenticate,
    validateCsrfToken,
    usersController.updateUserAvatar
);

router.get('/:userId', usersController.getUserById);
router.get('/', usersController.getUsers);
router.get('/search/history', authenticate, usersController.getUserSearchHistory);

router.post(
    '/search/history',
    authenticate,
    validateCsrfToken,
    usersController.saveUserSearchHistory
);

router.delete('/search/history', authenticate, usersController.clearSearchHistory);
router.delete('/search/history/item', authenticate, usersController.removeSearchHistoryItem);

router.post('/activity/track', authenticate, usersController.logUserActivity);
router.get('/activity/get', authenticate, usersController.getUserActivity);
router.get('/activity/:activityId/export', authenticate, usersController.exportActivityData);
router.get('/activity/export-all', authenticate, usersController.exportAllActivitiesData);
router.delete('/activity/:activityId/delete', authenticate, usersController.deleteUserActivity);
router.delete('/activity/clear', authenticate, usersController.clearUserActivities);


router.use('/push', pushRoute);

module.exports = router;