const { prisma } = require("../../../config/database");

class AnalyticsService {
    async getData() {
        return await prisma.analyticsEvent.findMany({
            orderBy: { pageType: 'desc' }
        })
    }
    async collectEvent(eventData) {
        const {
            eventName,
            timestamp,
            subdomain,
            pageUrl,
            referrer,
            device,
            pageType,
            category,
            city
        } = eventData;

        await prisma.analyticsEvent.create({
            data: {
                eventName,
                timestamp: timestamp ? new Date(timestamp) : new Date(),
                subdomain,
                pageUrl,
                referrer,
                device,
                pageType,
                category,
                city
            }
        });
    }

    async viewPost(postId, source) {};

    async clickPost(postId, source) {};
};

module.exports = new AnalyticsService();