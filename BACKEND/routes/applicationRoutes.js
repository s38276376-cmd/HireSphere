const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadResume } = require('../middleware/uploadMiddleware');

router.post(
  '/',
  protect,
  authorizeRoles('candidate'),
  uploadResume.single('resume'),
  applicationController.applyForJob
);
router.get('/my', protect, authorizeRoles('candidate'), applicationController.getMyApplications);
router.get(
  '/recruiter/pipeline',
  protect,
  authorizeRoles('recruiter'),
  applicationController.getRecruiterPipelineApplications
);
router.get(
  '/job/:jobId',
  protect,
  authorizeRoles('recruiter', 'admin'),
  applicationController.getJobApplications
);
router.get('/:id', protect, applicationController.getApplicationById);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('recruiter', 'admin'),
  applicationController.updateApplicationStatus
);
router.patch(
  '/:id/withdraw',
  protect,
  authorizeRoles('candidate'),
  applicationController.withdrawApplication
);
router.post(
  '/:id/notes',
  protect,
  authorizeRoles('recruiter', 'admin'),
  applicationController.addRecruiterNote
);
router.post(
  '/:id/offer',
  protect,
  authorizeRoles('recruiter', 'admin'),
  applicationController.issueOfferDetails
);
router.get('/:id/offer-letter', protect, applicationController.downloadOfferLetter);

module.exports = router;
