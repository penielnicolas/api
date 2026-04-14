const { catchAsync } = require("../../../utils/catch-async");

class AssurTransactionController { 
    init = catchAsync(async (req, res, next) => {});

    release = catchAsync(async (req, res, next) => {});

    refund = catchAsync(async (req, res, next) => {});
};

module.exports = new AssurTransactionController();