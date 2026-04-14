const { catchAsync } = require("../../../utils/catch-async");

class UsersController {
    getUsers = catchAsync(async (req, res, next) => {});

    ban = catchAsync(async (req, res, next) => {});

    suspend = catchAsync(async (req, res, next) => {});

    reported = catchAsync(async (req, res, next) => {});

    stats = catchAsync(async (req, res, next) => {});
};

module.exports = new UsersController();