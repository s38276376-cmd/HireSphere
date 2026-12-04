const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const ActivityLog = require('../models/ActivityLog');
const Report = require('../models/Report');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId, parsePagination } = require('../utils/validators');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { closeExpiredJobs } = require('../services/jobExpiryService');
const {
  getActiveCandidateIds,
  handleAccountDeactivationSideEffects,
  handleAccountReactivationSideEffects,
} = require('../services/accountLifecycleService');

exports.getPlatformAnalytics = asyncHandler(async (_req, res) => {
  await closeExpiredJobs();
  const activeCandidateIds = await getActiveCandidateIds();

  const [
    totalUsers,
    totalCandidates,
    totalRecruiters,
    totalCompanies,
    pendingCompanies,
    verifiedCompanies,
    totalJobs,
    activeJobs,
    inactiveJobs,
    totalApplications,
    applicationsByStatus,
    hiringStats,
    recentActivities,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'candidate' }),
    User.countDocuments({ role: 'recruiter' }),
    Company.countDocuments(),
    Company.countDocuments({ verificationStatus: 'pending' }),
    Company.countDocuments({ verificationStatus: 'verified' }),
    Job.countDocuments(),
    Job.countDocuments({ status: 'Active' }),
    Job.countDocuments({ status: { $in: ['Closed', 'Draft', 'Rejected'] } }),
    Application.countDocuments({ candidateId: { $in: activeCandidateIds } }),
    Application.aggregate([
      { $match: { candidateId: { $in: activeCandidateIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { candidateId: { $in: activeCandidateIds } } },
      {
        $group: {
          _id: {
            year: { $year: '$appliedAt' },
            month: { $month: '$appliedAt' },
          },
          total: { $sum: 1 },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    ActivityLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(12),
  ]);

  const statusMap = Object.fromEntries(applicationsByStatus.map((s) => [s._id, s.count]));
  const totalSelected = statusMap.Selected || 0;
  const openReportsCount = await Report.countDocuments({ status: 'Open' });
  const totalInterviews = await Interview.countDocuments({
    candidateId: { $in: activeCandidateIds },
  });

  res.json({
    success: true,
    data: {
      overview: {
        totalUsers,
        totalCandidates,
        totalRecruiters,
        registeredCompanies: totalCompanies,
        pendingCompanyVerifications: pendingCompanies,
        verifiedCompanies,
        totalJobs,
        activeJobs,
        inactiveJobs,
        totalApplications,
        totalSelected,
        totalInterviews,
        openReportsCount,
        selectionRate:
          totalApplications > 0
            ? Math.round((totalSelected / totalApplications) * 100)
            : 0,
      },
      applicationsByStatus: statusMap,
      monthlyTrends: hiringStats,
      recentActivities,
    },
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { role = '', status = '', search = '' } = req.query;

  const query = {};
  if (role) query.role = role;
  if (status) query.status = status;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: {
      users,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'User ID');
  const { status } = req.body;

  if (!['active', 'suspended', 'deactivated'].includes(status)) {
    throw new ApiError(400, 'Status must be active, suspended, or deactivated');
  }

  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'Administrators cannot suspend or deactivate themselves');
  }

  const targetUser = await User.findById(req.params.id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }
  if (targetUser.role === 'admin') {
    throw new ApiError(403, 'Administrator accounts are protected and cannot be modified');
  }

  targetUser.status = status;
  await targetUser.save();
  const user = targetUser;

  if (status === 'deactivated') {
    await handleAccountDeactivationSideEffects(user);
  } else if (status === 'active') {
    await handleAccountReactivationSideEffects(user);
  }

  await logActivity({
    userId: req.user._id,
    userRole: 'admin',
    action: 'USER_STATUS_CHANGED',
    description: `Set ${user.email} status to ${status}`,
    entityType: 'User',
    entityId: user._id,
  });

  res.json({
    success: true,
    message: `User account marked as ${status}`,
    data: { user },
  });
});

exports.listAllCompanies = asyncHandler(async (req, res) => {
  const { verificationStatus = '', search = '' } = req.query;
  const query = {};
  if (verificationStatus) query.verificationStatus = verificationStatus;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { industry: regex }, { location: regex }];
  }

  const companies = await Company.find(query)
    .populate('recruiterId', 'name email status')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { companies },
  });
});

exports.verifyCompany = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Company ID');
  const { verificationStatus, verificationNotes = '' } = req.body;

  if (!['verified', 'rejected', 'pending'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid verification status');
  }

  const company = await Company.findById(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found');
  }

  company.verificationStatus = verificationStatus;
  company.verificationNotes = verificationNotes;
  company.verifiedBy = req.user._id;
  company.verifiedAt = new Date();
  await company.save();

  // Automatically activate Pending Approval jobs once company is verified
  if (verificationStatus === 'verified') {
    await Job.updateMany(
      { companyId: company._id, status: 'Pending Approval' },
      { status: 'Active' }
    );
  }

  await createNotification({
    userId: company.recruiterId,
    title: `Company ${verificationStatus === 'verified' ? 'Verified' : 'Verification Update'}`,
    message:
      verificationStatus === 'verified'
        ? `${company.name} has been verified! Your jobs are now eligible to go live.`
        : `${company.name} verification status updated to ${verificationStatus}. ${verificationNotes}`,
    type: 'company',
    link: '/recruiter/company',
    metadata: { companyId: company._id, verificationStatus },
  });

  await logActivity({
    userId: req.user._id,
    userRole: 'admin',
    action: 'COMPANY_VERIFICATION',
    description: `Marked company ${company.name} as ${verificationStatus}`,
    entityType: 'Company',
    entityId: company._id,
  });

  res.json({
    success: true,
    message: `Company marked as ${verificationStatus}`,
    data: { company },
  });
});

exports.listAllJobs = asyncHandler(async (req, res) => {
  const { status = '', search = '' } = req.query;
  const query = {};
  if (status) query.status = status;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { location: regex }];
  }

  const jobs = await Job.find(query)
    .populate('companyId', 'name logo verificationStatus')
    .populate('recruiterId', 'name email')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { jobs },
  });
});

exports.moderateJob = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Job ID');
  const { status, moderationNotes = '', isFeatured } = req.body;

  if (status && !['Active', 'Rejected', 'Closed', 'Pending Approval'].includes(status)) {
    throw new ApiError(400, 'Invalid moderation status');
  }

  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (status === 'Active') {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    if (new Date(job.applicationDeadline) < startOfToday) {
      throw new ApiError(
        400,
        'Cannot approve or reopen an expired job posting. Update the application deadline first.'
      );
    }
  }

  if (status) job.status = status;
  if (moderationNotes !== undefined) job.moderationNotes = moderationNotes;
  if (isFeatured !== undefined) job.isFeatured = Boolean(isFeatured);

  await job.save();

  await createNotification({
    userId: job.recruiterId,
    title: 'Job Moderation Update',
    message: `Your job "${job.title}" status is now ${job.status}. ${moderationNotes}`,
    type: 'job',
    link: '/recruiter/jobs',
    metadata: { jobId: job._id, status: job.status },
  });

  await logActivity({
    userId: req.user._id,
    userRole: 'admin',
    action: 'JOB_MODERATED',
    description: `Moderated job "${job.title}" -> ${job.status}`,
    entityType: 'Job',
    entityId: job._id,
  });

  res.json({
    success: true,
    message: 'Job moderation updated',
    data: { job },
  });
});

exports.getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [logs, total] = await Promise.all([
    ActivityLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(),
  ]);

  res.json({
    success: true,
    data: {
      logs,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});
