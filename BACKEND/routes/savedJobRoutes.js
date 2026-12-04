const express = require('express');
const router = express.Router();
const savedJobController = require('../controllers/savedJobController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', protect, authorizeRoles('candidate'), savedJobController.getSavedJobs);
router.post('/', protect, authorizeRoles('candidate'), savedJobController.saveJob);
router.delete('/:jobId', protect, authorizeRoles('candidate'), savedJobController.removeSavedJob);

module.exports = router;
