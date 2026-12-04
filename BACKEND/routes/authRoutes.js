const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/uploadMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/reactivate', authController.reactivateAccount);
router.get('/me', protect, authController.getMe);
router.patch('/account', protect, uploadAvatar.single('avatar'), authController.updateAccount);
router.patch('/deactivate', protect, authController.deactivateAccount);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.post('/reset-password/:token', authController.resetPassword);

module.exports = router;
