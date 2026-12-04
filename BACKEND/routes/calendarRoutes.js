const express = require('express');
const router = express.Router();
const googleCalendarController = require('../controllers/googleCalendarController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get(
  '/google/status',
  protect,
  authorizeRoles('recruiter', 'admin'),
  googleCalendarController.getGoogleStatus
);
router.get(
  '/google/auth-url',
  protect,
  authorizeRoles('recruiter', 'admin'),
  googleCalendarController.getGoogleAuthUrl
);
router.get('/google/callback', googleCalendarController.handleGoogleCallback);
router.delete(
  '/google/disconnect',
  protect,
  authorizeRoles('recruiter', 'admin'),
  googleCalendarController.disconnectGoogle
);

module.exports = router;
