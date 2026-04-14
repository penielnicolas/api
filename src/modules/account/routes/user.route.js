const express = require('express');
const userController = require('../controllers/user.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const { authenticate } = require('../../../middlewares/auth');

const router = express.Router();

router.get('/:userId', userController.getUser);

router.post(
    '/address/update', 
    authenticate, 
    validateCsrfToken, 
    userController.saveUserAddress
);

router.put(
    '/:userId/name/update',
    authenticate,
    validateCsrfToken,
    userController.updateUserName
);
router.put(
    '/:userId/email/update',
    authenticate,
    validateCsrfToken,
    userController.updateUserEmail
);
router.put(
    '/:userId/password/update',
    authenticate,
    validateCsrfToken,
    userController.updateUserPassword
);

router.get(
    '/:userId/preferences',
    authenticate,
    userController.userPreferences
);


/***************************************/
// router.get('/:userId/ads', authenticate, userController.getUserAds);
/***************************************/

// router.put(
//     '/:userId/avatar/update',
//     authenticate,
//     validateCsrfToken,
//     userController.updateUserAvatar
// );

module.exports = router;