const Company = require('../models/Company');
const Job = require('../models/Job');
const User = require('../models/User');
const FEATURED_COMPANIES = require('../config/featuredCompanies');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { getPublicFileUrl, deleteStoredFile } = require('../config/storage');
const { ensureValidObjectId } = require('../utils/validators');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { closeExpiredJobs } = require('../services/jobExpiryService');

exports.getFeaturedCompanies = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: { companies: FEATURED_COMPANIES },
  });
});

exports.getFeaturedCompanyBySlug = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const featuredCompany = FEATURED_COMPANIES.find(
    (company) => company.slug === req.params.slug
  );

  if (!featuredCompany) {
    throw new ApiError(404, 'Featured company not found');
  }

  // Find corresponding MongoDB records (curated profile and any verified company record with exact match)
  const matchingCompanies = await Company.find({
    $or: [{ slug: featuredCompany.slug }, { name: featuredCompany.name }],
  }).lean();

  const curatedDoc = matchingCompanies.find((c) => c.isCuratedProfile) || matchingCompanies[0];
  if (!curatedDoc) {
    throw new ApiError(
      404,
      'Company database record not found. Please run the database seed.'
    );
  }

  const eligibleCompanyIds = matchingCompanies
    .filter((c) => c.isCuratedProfile || c.verificationStatus === 'verified')
    .map((c) => c._id);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Retrieve active, non-expired HireSphere jobs linked to this company (matching /jobs)
  const openJobs = await Job.find({
    companyId: { $in: eligibleCompanyIds },
    status: 'Active',
    applicationDeadline: { $gte: startOfToday },
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: {
      company: curatedDoc,
      openJobs,
      followersCount: curatedDoc.followers?.length || 0,
    },
  });
});

exports.registerCompany = asyncHandler(async (req, res) => {
  const existing = await Company.findOne({ recruiterId: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already registered a company profile');
  }

  const { name, description, website, careersUrl, coverImage, industry, location, size, foundedYear } =
    req.body;
  if (!name || !description || !industry || !location) {
    throw new ApiError(400, 'Company name, description, industry, and location are required');
  }

  const logo = req.file ? getPublicFileUrl('logos', req.file.filename) : '';

  const company = await Company.create({
    name: name.trim(),
    description: description.trim(),
    website: website ? website.trim() : '',
    careersUrl: careersUrl ? careersUrl.trim() : '',
    coverImage: coverImage ? coverImage.trim() : '',
    industry: industry.trim(),
    location: location.trim(),
    size: size || '51-200',
    foundedYear: foundedYear ? Number(foundedYear) : undefined,
    logo,
    recruiterId: req.user._id,
    verificationStatus: 'pending',
  });

  // Notify admins of new company verification request
  const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin._id,
        title: 'New Company Verification',
        message: `${company.name} submitted a company profile for verification.`,
        type: 'company',
        link: '/admin/companies',
        metadata: { companyId: company._id },
      })
    )
  );

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'COMPANY_REGISTERED',
    description: `Registered company ${company.name}`,
    entityType: 'Company',
    entityId: company._id,
  });

  res.status(201).json({
    success: true,
    message: 'Company registered and submitted for admin verification',
    data: { company },
  });
});

exports.getMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  res.json({
    success: true,
    data: { company },
  });
});

exports.updateMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  if (!company) {
    throw new ApiError(404, 'No company found for this recruiter. Please register one first.');
  }

  const { name, description, website, careersUrl, coverImage, industry, location, size, foundedYear } =
    req.body;
  if (name) company.name = name.trim();
  if (description) company.description = description.trim();
  if (website !== undefined) company.website = website.trim();
  if (careersUrl !== undefined) company.careersUrl = careersUrl.trim();
  if (coverImage !== undefined) company.coverImage = coverImage.trim();
  if (industry) company.industry = industry.trim();
  if (location) company.location = location.trim();
  if (size) company.size = size;
  if (foundedYear !== undefined) company.foundedYear = foundedYear ? Number(foundedYear) : undefined;

  if (req.file) {
    if (company.logo) {
      await deleteStoredFile('logos', company.logo);
    }
    company.logo = getPublicFileUrl('logos', req.file.filename);
  }

  await company.save();

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'COMPANY_UPDATED',
    description: `Updated company profile for ${company.name}`,
    entityType: 'Company',
    entityId: company._id,
  });

  res.json({
    success: true,
    message: 'Company profile updated',
    data: { company },
  });
});

exports.listCompanies = asyncHandler(async (req, res) => {
  const { search = '', industry = '', verifiedOnly = 'true', includeFeatured = 'false' } = req.query;
  const query = {};
  if (verifiedOnly === 'true') {
    query.verificationStatus = 'verified';
    query.isCuratedProfile = { $ne: true };
  } else if (includeFeatured !== 'true') {
    query.isCuratedProfile = { $ne: true };
  }
  if (industry) {
    query.industry = new RegExp(industry, 'i');
  }
  if (search) {
    query.$or = [
      { name: new RegExp(search, 'i') },
      { industry: new RegExp(search, 'i') },
      { location: new RegExp(search, 'i') },
    ];
  }

  await closeExpiredJobs();
  const companies = await Company.find(query).sort({ createdAt: -1 }).lean();
  const companyIds = companies.map((c) => c._id);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const jobCounts = await Job.aggregate([
    {
      $match: {
        companyId: { $in: companyIds },
        status: 'Active',
        applicationDeadline: { $gte: startOfToday },
      },
    },
    { $group: { _id: '$companyId', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(jobCounts.map((item) => [String(item._id), item.count]));
  const enriched = companies.map((c) => ({
    ...c,
    openJobsCount: countMap.get(String(c._id)) || 0,
    followersCount: Array.isArray(c.followers) ? c.followers.length : 0,
  }));

  res.json({
    success: true,
    data: { companies: enriched },
  });
});

exports.getCompanyById = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  ensureValidObjectId(req.params.id, 'Company ID');
  const company = await Company.findById(req.params.id).populate('recruiterId', 'name email');

  if (!company) {
    throw new ApiError(404, 'Company not found');
  }

const canDisplayJobs =
  company.isCuratedProfile ||
  company.verificationStatus === 'verified';

const startOfToday = new Date();
startOfToday.setHours(0, 0, 0, 0);

const openJobs = canDisplayJobs
  ? await Job.find({
      companyId: company._id,
      status: 'Active',
      applicationDeadline: { $gte: startOfToday },
    })
      .sort({ createdAt: -1 })
      .lean()
  : [];

  const isFollowing = req.user
    ? company.followers.some((id) => String(id) === String(req.user._id))
    : false;

  res.json({
    success: true,
    data: {
      company,
      openJobs,
      followersCount: company.followers.length,
      isFollowing,
    },
  });
});

exports.toggleFollowCompany = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Company ID');
  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found');
  }

  const userIdStr = String(req.user._id);
  const alreadyFollowing = company.followers.some((id) => String(id) === userIdStr);

  if (alreadyFollowing) {
    company.followers = company.followers.filter((id) => String(id) !== userIdStr);
  } else {
    company.followers.push(req.user._id);
  }

  await company.save();

  res.json({
    success: true,
    message: alreadyFollowing ? `Unfollowed ${company.name}` : `Following ${company.name}`,
    data: {
      isFollowing: !alreadyFollowing,
      followersCount: company.followers.length,
    },
  });
});
