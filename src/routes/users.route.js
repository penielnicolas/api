const express = require('express');
const webpush = require('web-push');
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middlewares/auth');
const { csrfDebug, validateCsrfToken } = require('../middlewares/csrf');
const router = express.Router();

// ✅ VAPID keys (utilise celles générées avant)
webpush.setVapidDetails(
    'mailto:support@adscity.net',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);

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
    '/:userId/password/update',
    authenticate,
    validateCsrfToken,
    usersController.updateUserPassword
);
router.put(
    '/:userId/avatar/update',
    authenticate,
    validateCsrfToken,
    usersController.updateUserAvatar
);

router.post(
    '/address/update',
    authenticate,
    validateCsrfToken,
    usersController.saveUserAddress
);

router.get('/:userId', usersController.getUserById);
router.get('/', usersController.getUsers);

router.post('/activity/track', authenticate, usersController.logUserActivity);
router.get('/activity/get', authenticate, usersController.getUserActivity);
router.get('/activity/:activityId/export', authenticate, usersController.exportActivityData);
router.get('/activity/export-all', authenticate, usersController.exportAllActivitiesData);
router.delete('/activity/:activityId/delete', authenticate, usersController.deleteUserActivity);
router.delete('/activity/clear', authenticate, usersController.clearUserActivities);



// Route pour enregistrer la subscription
router.post('/push/subscribe', usersController.subscribe);

// Déclencher une notification manuellement (ex: test)
router.post("/push/notify", usersController.notify);


/***************************************/
router.get('/:userId/ads', authenticate, usersController.getUserAds);
/***************************************/

module.exports = router;