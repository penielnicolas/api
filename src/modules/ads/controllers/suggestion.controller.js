const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const suggestionService = require("../services/suggestion.service");

class SuggestionController {
    get = catchAsync(async (req, res, next) => {
        const { q, lang='fr', includeSubcategories = 'true' } = req.query;

        const result = await suggestionService.get(q, lang, includeSubcategories, req);

        if (!result.success) {
            return next(new AppError("Aucune suggestion", 400));
        }

        res.status(200).json({
            success: true,
            results: result.suggestionsLength,
            data: result.suggestions
        })
    });
};

module.exports = new SuggestionController();