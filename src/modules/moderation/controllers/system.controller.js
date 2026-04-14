const { catchAsync } = require("../../../utils/catch-async");

class SystemController {
    logs = catchAsync(async (req, res, next) => {});

    get = catchAsync(async (req, res, next) => {});

    create = catchAsync(async (req, res, next) => {});
};

module.exports = new SystemController();