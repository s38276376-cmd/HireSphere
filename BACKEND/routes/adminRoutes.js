const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const reportController = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/analytics', adminController.getPlatformAnalytics);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.get('/companies', adminController.listAllCompanies);
router.patch('/companies/:id/verify', adminController.verifyCompany);
router.get('/jobs', adminController.listAllJobs);
router.patch('/jobs/:id/moderate', adminController.moderateJob);
router.get('/logs', adminController.getActivityLogs);
router.get('/reports', reportController.listReports);
router.patch('/reports/:id', reportController.updateReportStatus);

module.exports = router;
