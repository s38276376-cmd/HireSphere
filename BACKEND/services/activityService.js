const ActivityLog = require('../models/ActivityLog');

/**
 * Record platform activity without breaking the primary request flow
 * if logging fails unexpectedly.
 */
const logActivity = async ({
  userId,
  userRole = 'system',
  action,
  description = '',
  entityType,
  entityId = null,
}) => {
  try {
    await ActivityLog.create({
      userId,
      userRole,
      action,
      description,
      entityType,
      entityId,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[ActivityLog Error]', err.message);
  }
};

module.exports = { logActivity };
