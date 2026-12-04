const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const analyticsController = require('../controllers/analyticsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/public/stats', analyticsController.getPublicStats);
router.post('/reports', protect, reportController.createReport);
router.get(
  '/analytics/recruiter',
  protect,
  authorizeRoles('recruiter'),
  analyticsController.getRecruiterAnalytics
);
router.get(
  '/analytics/candidate',
  protect,
  authorizeRoles('candidate'),
  analyticsController.getCandidateDashboardStats
);

module.exports = router;
