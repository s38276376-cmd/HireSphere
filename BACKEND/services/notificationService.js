const Notification = require('../models/Notification');

let ioInstance = null;

const registerSocketServer = (io) => {
  ioInstance = io;
};

/**
 * Persist notification to MongoDB and push real-time event only to
 * the intended recipient's Socket.IO room.
 */
const createNotification = async ({
  userId,
  title = 'HireSphere Update',
  message,
  type = 'system',
  link = '',
  metadata = {},
}) => {
  if (!userId || !message) return null;

  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    link,
    metadata,
  });

  if (ioInstance) {
    ioInstance.to(`user:${String(userId)}`).emit('notification:new', notification);
  }

  return notification;
};

module.exports = {
  registerSocketServer,
  createNotification,
};
