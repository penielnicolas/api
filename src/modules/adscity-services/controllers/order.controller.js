const { catchAsync } = require("../../../utils/catch-async");
const orderService = require("../services/order.service");

class OrderController {
    create = catchAsync(async (req, res) => {
        const userId = req.user.id;

        const payload = {
            ...req.body,

            fileUrl: req.file?.path || null,
            fileType: req.file?.mimetype || null,
            fileSize: req.file?.size || null,
        };

        const newOrder = await orderService.create(payload, userId);

        res.status(201).json({
            success: true,
            data: newOrder.order
        });
    });
};

module.exports = new OrderController();