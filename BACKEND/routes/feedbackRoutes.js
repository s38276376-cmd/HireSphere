const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/', protect, authorizeRoles('recruiter', 'admin'), feedbackController.submitFeedback);
router.get('/interview/:interviewId', protect, feedbackController.getFeedbackByInterview);
router.get('/application/:applicationId', protect, feedbackController.getFeedbackByApplication);

module.exports = router;
