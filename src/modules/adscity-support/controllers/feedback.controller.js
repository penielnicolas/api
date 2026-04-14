const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const feedbackService = require("../services/feedback.service");

class FeedbackController {
    sendFeedback = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        const { helpful, comment } = req.body;
        const userId = req.user.id;

        if (typeof helpful !== 'boolean') {
            return next(new AppError('Le champ "helpful" est requis et doit être un boolean', 400))
        }

        const feedback = await feedbackService.addArticleFeedback(
            id,
            userId,
            helpful,
            comment
        );

        res.status(201).json({
            success: true,
            data: feedback,
            message: 'Feedback envoyé avec succès'
        });
    });
};

module.exports = new FeedbackController();