const express = require('express');
const router = express.Router();
const interviewController = require('../controllers/interviewController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/', protect, authorizeRoles('recruiter', 'admin'), interviewController.scheduleInterview);
router.get('/my', protect, interviewController.getMyInterviews);
router.get(
  '/application/:applicationId',
  protect,
  interviewController.getApplicationInterviews
);
router.patch(
  '/:id/reschedule',
  protect,
  authorizeRoles('recruiter', 'admin'),
  interviewController.rescheduleInterview
);
router.post(
  '/:id/regenerate-meet',
  protect,
  authorizeRoles('recruiter', 'admin'),
  interviewController.regenerateInterviewMeet
);
router.patch(
  '/:id/cancel',
  protect,
  authorizeRoles('recruiter', 'admin'),
  interviewController.cancelInterview
);
router.get('/:id/ics', protect, interviewController.downloadInterviewIcs);

module.exports = router;
