const express = require('express');
const router = express.Router();
const profileController = require('../controllers/candidateProfileController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadResume, uploadAvatar } = require('../middleware/uploadMiddleware');

router.get('/me', protect, authorizeRoles('candidate'), profileController.getMyProfile);
router.put('/me', protect, authorizeRoles('candidate'), profileController.updateMyProfile);
router.post(
  '/me/avatar',
  protect,
  authorizeRoles('candidate'),
  uploadAvatar.single('avatar'),
  profileController.uploadProfilePicture
);
router.post(
  '/me/resume',
  protect,
  authorizeRoles('candidate'),
  uploadResume.single('resume'),
  profileController.uploadResumeFile
);
router.post(
  '/me/parse-resume',
  protect,
  authorizeRoles('candidate'),
  uploadResume.single('resume'),
  profileController.parseMyResume
);
router.post(
  '/me/confirm-parsed',
  protect,
  authorizeRoles('candidate'),
  profileController.confirmParsedProfile
);
router.get(
  '/:userId',
  protect,
  authorizeRoles('recruiter', 'admin'),
  profileController.getCandidateProfileById
);

module.exports = router;
