const { catchAsync } = require("../../../utils/catch-async");
const postService = require("../services/post.service");

class PostController {
    getFilters = catchAsync(async (req, res, next) => {
        const { city, category, subCategory, priceFrom } = req.query;
        const results = await postService.getFilters({ city, category, subCategory, priceFrom });
        
        res.status(200).json({
            success: true,
            data: results
        });
    });

    uploadImages = catchAsync(async (req, res, next) => {});
};

module.exports = new PostController();