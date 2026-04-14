const { prisma } = require("../../../config/database");

class CalendarService {
    async getEvents() {};

    async getEventById(id) {};

    async createEvent(userId, eventData) {
        const newEvent = await prisma.calendarEvent.create({
            data: {
                ...eventData,
                createdBy: userId
            }
        });

        return newEvent;
    };

    async updateEvent(id, eventData) {};

    async deleteEvent(id) {};

    async getStats() {};
};

module.exports = new CalendarService();