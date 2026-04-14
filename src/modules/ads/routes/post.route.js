const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const postController = require('../controllers/post.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const postValidation = require('../validations/post.validation');
const { validateContentType, createAdLimiter } = require('../../../middlewares/security');

const router = express.Router();

router.get('/', postController.getMany);
router.get('/:postId', postController.getPostById);
router.get('/:postId/related', postController.related);
router.get('/category/:categoryId', postController.getAdsByCategory);
router.get('/users/:userId', postController.getAdsByUserId);


router.use(authenticate);
router.post('/:postId/metrics', postController.trackMetric);
router.delete('/:postId/delete', postController.delete);
router.get('/users/:userId', postController.userPosts);
router.get('/user/reactions', postController.userReactions);
router.get('/:postId/reactions', postController.reactions);

router.get('/:postId/save-status', postController.saveStatus);
router.get('/:postId/share-status', postController.shareStatus);


router.use(validateCsrfToken);
router.post('/:postId/save', postController.save);
router.post('/:postId/react', postController.react);
router.post('/:postId/view', postController.view);
router.post('/:postId/share', postController.share);
router.post('/:postId/click', postController.click);
router.post('/:postId/repost', postController.repost);

router.use(validateContentType);
router.post(
    '/create',
    createAdLimiter,
    postValidation.validateCreate,
    postController.create
);

module.exports = router;