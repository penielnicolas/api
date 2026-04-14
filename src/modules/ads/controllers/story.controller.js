const { catchAsync } = require("../../../utils/catch-async");
const storyService = require("../services/story.service");

class StoryController {
    // POST /ads/stories
    createStory = catchAsync(async (req, res) => {
        const userId = req.user.id;
        const file = req.file;

        let { caption, productId, poll, textContent, bgColor, type } = req.body;

        const adId = productId || null;

        // ✅ FIX POLL
        if (poll) {
            try {
                poll = JSON.parse(poll);

                // sécurité
                if (!Array.isArray(poll)) {
                    throw new Error();
                }

            } catch {
                return res.status(400).json({
                    success: false,
                    message: 'Format du sondage invalide'
                });
            }
        }

        const story = await storyService.createStory(userId, file, {
            caption,
            adId,
            poll,
            textContent,
            bgColor,
            type
        });

        res.status(201).json({ success: true, data: story });
    });

    reactToStory = catchAsync(async (req, res) => {
        const userId = req.user.id;
        const { storyId } = req.params;
        const { emoji } = req.body;

        const reaction = await storyService.reactToStory({
            userId,
            storyId,
            emoji
        });

        res.json({ success: true, data: reaction });
    });

    // GET /ads/stories/feed
    getFeedStories = catchAsync(async (req, res) => {
        const viewerId = req.user.id;
        const stories = await storyService.getFeedStories(viewerId);
        res.json({ success: true, data: stories });
    });

    // GET /ads/stories/user/:authorId
    getAuthorStories = catchAsync(async (req, res) => {
        const { authorId } = req.params;
        const viewerId = req.user.id;
        const stories = await storyService.getAuthorStories(authorId, viewerId);
        res.json({ success: true, data: stories });
    });

    // PATCH /ads/stories/:storyId/view
    markViewed = catchAsync(async (req, res) => {
        const { storyId } = req.params;
        const viewerId = req.user.id;
        await storyService.markViewed(storyId, viewerId);
        res.json({ success: true });
    });

    // POST /ads/stories/:storyId/vote
    votePoll = catchAsync(async (req, res) => {
        const { storyId } = req.params;
        const { optionId } = req.body;
        const voterId = req.user.id;

        if (!optionId) {
            return res.status(400).json({ success: false, message: 'optionId requis' });
        }

        const vote = await storyService.votePoll(storyId, optionId, voterId);
        res.json({ success: true, data: vote });
    });

    // DELETE /ads/stories/:storyId
    deleteStory = catchAsync(async (req, res) => {
        const { storyId } = req.params;
        const userId = req.user.id;
        await storyService.deleteStory(storyId, userId);
        res.json({ success: true });
    });
}

module.exports = new StoryController();