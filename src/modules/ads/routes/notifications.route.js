const express = require('express');
const { authenticate } = require('../../../middlewares/auth');
const notificationsController = require('../controllers/notifications.controller');
const { validateCsrfToken } = require('../../../middlewares/csrf');

const router = express.Router();

router.use(authenticate);

router.get('/vapid-key', (req, res) => {
    console.log("vapid-key ", process.env.VAPID_PUBLIC_KEY)
    res.json({ vapidPublicKey: process.env.VAPID_PUBLIC_KEY })
});
router.post('/send', notificationsController.send);
router.get('/', notificationsController.getForUser);

router.use(validateCsrfToken);

// ─── POST /register — Enregistrer un token ───────────────────
router.post('/register', notificationsController.register);
// ─── POST /unregister — Révoquer un token ────────────────────
router.post('/unregister', notificationsController.unregister);
// ─── PATCH /:id/read — Marquer une notif comme lue ───────────
router.patch('/:id/read', notificationsController.markAsRead)

// ─── PATCH /read-all — Tout marquer comme lu ─────────────────
router.patch('/read-all', notificationsController.markAllAsRead);


module.exports = router;