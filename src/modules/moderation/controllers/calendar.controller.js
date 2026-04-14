const { catchAsync } = require("../../../utils/catch-async");
const calendarService = require("../services/calendar.service");

class CalendarController {
    getEvents = catchAsync(async (req, res, next) => { });

    getEventById = catchAsync(async (req, res, next) => { });

    createEvent = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const eventData = req.body;

        const newEvent = await calendarService.createEvent(userId, eventData);

        res.status(201).json({
            success: true,
            data: {
                event: newEvent
            }
        });
    });

    updateEvent = catchAsync(async (req, res, next) => { });

    deleteEvent = catchAsync(async (req, res, next) => { });

    stats = catchAsync(async (req, res, next) => { });
};

module.exports = new CalendarController();