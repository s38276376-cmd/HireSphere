const express = require('express');
const router = express.Router();
const jobController = require('../controllers/jobController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, jobController.listJobs);
router.get('/recommended', protect, authorizeRoles('candidate'), jobController.getRecommendedJobs);
router.get('/recruiter/my', protect, authorizeRoles('recruiter'), jobController.getRecruiterJobs);
router.get('/:id', optionalAuth, jobController.getJobById);
router.post('/', protect, authorizeRoles('recruiter'), jobController.createJob);
router.put('/:id', protect, authorizeRoles('recruiter', 'admin'), jobController.updateJob);
router.patch('/:id/close', protect, authorizeRoles('recruiter', 'admin'), jobController.closeJob);
router.delete('/:id', protect, authorizeRoles('recruiter', 'admin'), jobController.deleteJob);

module.exports = router;
