const pushService = require("../modules/account/services/push.service");

class NotificationService {
    async notifyUser({ userId, title, body, url, image }, senderId = null) { 
        // PUSH
        await pushService.notify(senderId??'SYSTEM', {
            userId,
            title,
            body,
            url,
            image
        });

        // EMAIL (optionnel)
    };
};

module.exports = new NotificationService();