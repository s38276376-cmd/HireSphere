const Job = require('../models/Job');
const Company = require('../models/Company');
const CandidateProfile = require('../models/CandidateProfile');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const {
  ensureValidObjectId,
  parsePagination,
  normalizeStringArray,
  formatSalaryRange,
} = require('../utils/validators');
const { calculateSkillMatch } = require('../services/matchingService');
const { logActivity } = require('../services/activityService');
const { closeExpiredJobs } = require('../services/jobExpiryService');

exports.createJob = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiterId: req.user._id });
  if (!company) {
    throw new ApiError(400, 'Please register your company before posting a job');
  }

  if (company.verificationStatus === 'rejected') {
    throw new ApiError(403, 'Your company registration was rejected and cannot post jobs');
  }

  const {
    title,
    description,
    responsibilities,
    qualifications,
    jobType,
    workMode,
    location,
    experienceLevel,
    experienceMinYears,
    experienceMaxYears,
    salaryMin,
    salaryMax,
    salaryCurrency,
    requiredSkills,
    applicationDeadline,
    vacancyCount,
    status,
  } = req.body;

  if (!title || !description || !location || !applicationDeadline) {
    throw new ApiError(400, 'Title, description, location, and application deadline are required');
  }

  const minSal = Number(salaryMin) || 0;
  const maxSal = Number(salaryMax) || 0;
  const currency = 'INR';

  // If company is pending verification, publish as Pending Approval unless saved as Draft
  let initialStatus = status === 'Draft' ? 'Draft' : 'Active';
  if (company.verificationStatus === 'pending' && initialStatus === 'Active') {
    initialStatus = 'Pending Approval';
  }

  const job = await Job.create({
    title: title.trim(),
    description: description.trim(),
    responsibilities: normalizeStringArray(responsibilities),
    qualifications: normalizeStringArray(qualifications),
    jobType: jobType || 'Full-time',
    workMode: workMode || 'Hybrid',
    location: location.trim(),
    experienceLevel: experienceLevel || 'Mid Level',
    experienceMinYears: Number(experienceMinYears) || 0,
    experienceMaxYears: Number(experienceMaxYears) || 5,
    salaryMin: minSal,
    salaryMax: maxSal,
    salaryCurrency: currency,
    salaryDisplay: formatSalaryRange(minSal, maxSal, currency),
    requiredSkills: normalizeStringArray(requiredSkills),
    applicationDeadline: new Date(applicationDeadline),
    vacancyCount: Math.max(1, Number(vacancyCount) || 1),
    status: initialStatus,
    companyId: company._id,
    recruiterId: req.user._id,
  });

  await job.populate('companyId', 'name logo location industry verificationStatus');

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'JOB_CREATED',
    description: `Posted job "${job.title}" (${job.status})`,
    entityType: 'Job',
    entityId: job._id,
  });

  res.status(201).json({
    success: true,
    message:
      initialStatus === 'Pending Approval'
        ? 'Job saved as Pending Approval until your company is verified by an admin'
        : 'Job created successfully',
    data: { job },
  });
});

exports.listJobs = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const { page, limit, skip } = parsePagination(req.query);
  const {
    search = '',
    location = '',
    workMode = '',
    jobType = '',
    experienceLevel = '',
    companyId = '',
    salaryMin = '',
    salaryMax = '',
    sort = 'recent',
    featured = '',
  } = req.query;

  const filter = {
    status: 'Active',
    applicationDeadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
  };

  if (workMode) {
    const modes = normalizeStringArray(workMode);
    if (modes.length > 0) filter.workMode = { $in: modes };
  }

  if (jobType) {
    const types = normalizeStringArray(jobType);
    if (types.length > 0) filter.jobType = { $in: types };
  }

  if (experienceLevel) {
    filter.experienceLevel = experienceLevel;
  }

  if (location) {
    filter.location = new RegExp(location.trim(), 'i');
  }

  if (companyId) {
    ensureValidObjectId(companyId, 'Company ID');
    filter.companyId = companyId;
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (salaryMin) {
    filter.salaryMax = { $gte: Number(salaryMin) };
  }
  if (salaryMax) {
    filter.salaryMin = { $lte: Number(salaryMax) };
  }

  if (search && search.trim()) {
    const term = search.trim();
    const regex = new RegExp(term, 'i');
    const matchingCompanies = await Company.find({ name: regex }).select('_id');
    const companyIds = matchingCompanies.map((c) => c._id);

    filter.$or = [
      { title: regex },
      { description: regex },
      { location: regex },
      { requiredSkills: regex },
      ...(companyIds.length > 0 ? [{ companyId: { $in: companyIds } }] : []),
    ];
  }

  let sortStage = { createdAt: -1 };
  if (sort === 'salary_high') sortStage = { salaryMax: -1, createdAt: -1 };
  if (sort === 'deadline') sortStage = { applicationDeadline: 1 };

  const [jobs, total, workModeFacets, jobTypeFacets] = await Promise.all([
    Job.find(filter)
      .populate('companyId', 'name logo location industry verificationStatus isCuratedProfile website careersUrl')
      .sort(sortStage)
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
    Job.aggregate([
      { $match: { status: 'Active', applicationDeadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } } },
      { $group: { _id: '$workMode', count: { $sum: 1 } } },
    ]),
    Job.aggregate([
      { $match: { status: 'Active', applicationDeadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } } },
      { $group: { _id: '$jobType', count: { $sum: 1 } } },
    ]),
  ]);

  let savedJobIds = new Set();
  let appliedJobIds = new Set();
  let candidateSkills = [];

  if (req.user && req.user.role === 'candidate') {
    const [saved, applied, profile] = await Promise.all([
      SavedJob.find({ userId: req.user._id }).select('jobId'),
      Application.find({ candidateId: req.user._id }).select('jobId'),
      CandidateProfile.findOne({ userId: req.user._id }).select('skills'),
    ]);
    savedJobIds = new Set(saved.map((s) => String(s.jobId)));
    appliedJobIds = new Set(applied.map((a) => String(a.jobId)));
    candidateSkills = profile?.skills || [];
  }

  const enrichedJobs = jobs.map((job) => ({
    ...job,
    isSaved: savedJobIds.has(String(job._id)),
    hasApplied: appliedJobIds.has(String(job._id)),
    ...(req.user && req.user.role === 'candidate'
      ? { skillMatch: calculateSkillMatch(candidateSkills, job.requiredSkills) }
      : {}),
  }));

  res.json({
    success: true,
    data: {
      jobs: enrichedJobs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      facets: {
        workMode: Object.fromEntries(workModeFacets.map((f) => [f._id, f.count])),
        jobType: Object.fromEntries(jobTypeFacets.map((f) => [f._id, f.count])),
      },
    },
  });
});

exports.getRecommendedJobs = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  const candidateSkills = profile?.skills || [];

  const activeJobs = await Job.find({
    status: 'Active',
    applicationDeadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
  })
    .populate('companyId', 'name logo location industry verificationStatus isCuratedProfile website careersUrl')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  const ranked = activeJobs
    .map((job) => ({
      ...job,
      skillMatch: calculateSkillMatch(candidateSkills, job.requiredSkills),
    }))
    .sort((a, b) => b.skillMatch.matchScore - a.skillMatch.matchScore)
    .slice(0, 6);

  res.json({
    success: true,
    data: { jobs: ranked },
  });
});

exports.getRecruiterJobs = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const { status = '' } = req.query;
  const query = { recruiterId: req.user._id };
  if (status) query.status = status;

  const jobs = await Job.find(query)
    .populate('companyId', 'name logo verificationStatus')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: { jobs },
  });
});

exports.getJobById = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Job ID');
  await closeExpiredJobs();
  const job = await Job.findById(req.params.id)
    .populate('companyId', 'name logo description website careersUrl industry location size verificationStatus isCuratedProfile')
    .populate('recruiterId', 'name email');

  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  let isSaved = false;
  let existingApplication = null;
  let skillMatch = null;

  if (req.user && req.user.role === 'candidate') {
    const [saved, application, profile] = await Promise.all([
      SavedJob.findOne({ userId: req.user._id, jobId: job._id }),
      Application.findOne({ candidateId: req.user._id, jobId: job._id }).select('status appliedAt'),
      CandidateProfile.findOne({ userId: req.user._id }).select('skills'),
    ]);
    isSaved = Boolean(saved);
    existingApplication = application;
    skillMatch = calculateSkillMatch(profile?.skills || [], job.requiredSkills);
  }

  res.json({
    success: true,
    data: {
      job,
      isSaved,
      existingApplication,
      skillMatch,
    },
  });
});

exports.updateJob = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Job ID');
  const job = await Job.findById(req.params.id);

  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (String(job.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to edit this job');
  }

  const fields = [
    'title',
    'description',
    'jobType',
    'workMode',
    'location',
    'experienceLevel',
    'experienceMinYears',
    'experienceMaxYears',
    'salaryMin',
    'salaryMax',
    'salaryCurrency',
    'applicationDeadline',
    'vacancyCount',
    'status',
  ];

  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      job[field] = req.body[field];
    }
  });
  job.salaryCurrency = 'INR';

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (job.status === 'Active' && new Date(job.applicationDeadline) < startOfToday) {
    throw new ApiError(
      400,
      'Please update the application deadline to a future date before reopening this job.'
    );
  }

  if (req.body.responsibilities !== undefined) {
    job.responsibilities = normalizeStringArray(req.body.responsibilities);
  }
  if (req.body.qualifications !== undefined) {
    job.qualifications = normalizeStringArray(req.body.qualifications);
  }
  if (req.body.requiredSkills !== undefined) {
    job.requiredSkills = normalizeStringArray(req.body.requiredSkills);
  }

  job.salaryDisplay = formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency);
  await job.save();
  await job.populate('companyId', 'name logo location industry verificationStatus');

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'JOB_UPDATED',
    description: `Updated job "${job.title}"`,
    entityType: 'Job',
    entityId: job._id,
  });

  res.json({
    success: true,
    message: 'Job updated successfully',
    data: { job },
  });
});

exports.closeJob = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Job ID');
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (String(job.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to close this job');
  }

  job.status = 'Closed';
  await job.save();

  res.json({
    success: true,
    message: 'Job posting closed',
    data: { job },
  });
});

exports.deleteJob = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Job ID');
  const job = await Job.findById(req.params.id);
  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (String(job.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this job');
  }

  await Application.deleteMany({ jobId: job._id });
  await SavedJob.deleteMany({ jobId: job._id });
  await job.deleteOne();

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'JOB_DELETED',
    description: `Deleted job "${job.title}"`,
    entityType: 'Job',
    entityId: job._id,
  });

  res.json({
    success: true,
    message: 'Job deleted successfully',
  });
});
