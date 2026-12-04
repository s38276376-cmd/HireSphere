const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, notificationController.getMyNotifications);
router.patch('/read-all', protect, notificationController.markAllNotificationsRead);
router.patch('/:id/read', protect, notificationController.markNotificationRead);

module.exports = router;
