const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { protect, optionalAuth, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');

router.get('/', companyController.listCompanies);

router.get('/featured', companyController.getFeaturedCompanies);

router.get(
  '/featured/:slug',
  companyController.getFeaturedCompanyBySlug
);
router.get('/my', protect, authorizeRoles('recruiter'), companyController.getMyCompany);
router.post(
  '/',
  protect,
  authorizeRoles('recruiter'),
  uploadLogo.single('logo'),
  companyController.registerCompany
);
router.put(
  '/my',
  protect,
  authorizeRoles('recruiter'),
  uploadLogo.single('logo'),
  companyController.updateMyCompany
);
router.get('/:id', optionalAuth, companyController.getCompanyById);
router.post('/:id/follow', protect, companyController.toggleFollowCompany);

module.exports = router;
