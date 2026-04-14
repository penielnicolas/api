const { catchAsync } = require("../../../utils/catch-async");
const { mockData } = require("../data");

class PostsController {
    get = catchAsync(async (req, res, next) => {
        const marketPosts = mockData;
        res.send(marketPosts)
    });

    getById = catchAsync(async (req, res, next) => {
        const { id } = req.params;
        console.log(id)
        const marketPost = mockData.find(p => p.id === id);
        res.send(marketPost)
    });
};

module.exports = new PostsController();