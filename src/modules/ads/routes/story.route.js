const express = require('express');
const storyController = require('../controllers/story.controller');
const { authenticate } = require('../../../middlewares/auth');
const { validateCsrfToken } = require('../../../middlewares/csrf');
const upload = require('../../uploads/upload.middleware');

const router = express.Router();



router.use(authenticate);
router.get('/feed', storyController.getFeedStories);
router.get('/user/:authorId', storyController.getAuthorStories);
router.post('/', upload.single('media'), storyController.createStory);
router.patch('/:storyId/view', storyController.markViewed);

router.use(validateCsrfToken);

router.post('/:storyId/vote', storyController.votePoll);
router.post('/:storyId/react', storyController.reactToStory);
router.delete('/:storyId', storyController.deleteStory);


module.exports = router;