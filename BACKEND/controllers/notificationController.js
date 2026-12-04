const Notification = require('../models/Notification');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId } = require('../utils/validators');

exports.getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = await Notification.countDocuments({
    userId: req.user._id,
    isRead: false,
  });

  res.json({
    success: true,
    data: { notifications, unreadCount },
  });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Notification ID');
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  res.json({
    success: true,
    data: { notification },
  });
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { isRead: true }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read',
  });
});
