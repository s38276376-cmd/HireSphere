const Application = require('../models/Application');
const Job = require('../models/Job');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { getPublicFileUrl } = require('../config/storage');
const { ensureValidObjectId } = require('../utils/validators');
const { calculateSkillMatch } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { streamOfferLetterPdf } = require('../services/offerLetterService');
const { closeExpiredJobs } = require('../services/jobExpiryService');
const { getActiveCandidateIds } = require('../services/accountLifecycleService');
const {
  ALL_APPLICATION_STAGES,
  RECRUITER_SETTABLE_STATUSES,
  WITHDRAWABLE_STAGES,
} = require('../config/applicationStages');

const ALLOWED_STATUSES = ALL_APPLICATION_STAGES;

exports.applyForJob = asyncHandler(async (req, res) => {
  const { jobId, coverLetter = '' } = req.body;
  ensureValidObjectId(jobId, 'Job ID');
  await closeExpiredJobs();

  const job = await Job.findById(jobId).populate('companyId', 'name');
  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (job.status !== 'Active') {
    throw new ApiError(400, 'This job is no longer accepting applications');
  }

  if (new Date(job.applicationDeadline) < new Date(new Date().setHours(0, 0, 0, 0))) {
    throw new ApiError(400, 'The application deadline for this job has passed');
  }

  const existing = await Application.findOne({
    jobId: job._id,
    candidateId: req.user._id,
  });
  if (existing) {
    throw new ApiError(409, 'You have already applied for this position');
  }

  const profile = await CandidateProfile.findOne({ userId: req.user._id });
  let resumeData = null;

  if (req.file) {
    resumeData = {
      url: getPublicFileUrl('resumes', req.file.filename),
      originalName: req.file.originalname,
      fileName: req.file.filename,
    };
  } else if (profile && profile.resume && profile.resume.url) {
    resumeData = {
      url: profile.resume.url,
      originalName: profile.resume.originalName || 'Resume.pdf',
      fileName: profile.resume.fileName || '',
    };
  } else {
    throw new ApiError(
      400,
      'Please upload a PDF resume or add one to your profile before applying'
    );
  }

  const skillMatch = calculateSkillMatch(profile?.skills || [], job.requiredSkills || []);

  const application = await Application.create({
    jobId: job._id,
    candidateId: req.user._id,
    companyId: job.companyId._id || job.companyId,
    resume: resumeData,
    coverLetter: String(coverLetter).trim(),
    status: 'Applied',
    statusHistory: [
      {
        status: 'Applied',
        changedAt: new Date(),
        changedBy: req.user._id,
        note: 'Application submitted',
      },
    ],
    matchScore: skillMatch.matchScore,
    matchedSkills: skillMatch.matchedSkills,
    missingSkills: skillMatch.missingSkills,
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { applicationsCount: 1 } });

  await Promise.all([
    createNotification({
      userId: req.user._id,
      title: 'Application Confirmed',
      message: `Your application for ${job.title} at ${job.companyId.name} has been submitted.`,
      type: 'application',
      link: `/candidate/applications/${application._id}`,
      metadata: { applicationId: application._id, jobId: job._id },
    }),
    createNotification({
      userId: job.recruiterId,
      title: 'New Candidate Application',
      message: `${req.user.name} applied for ${job.title}.`,
      type: 'application',
      link: `/recruiter/jobs/${job._id}/applicants`,
      metadata: { applicationId: application._id, jobId: job._id },
    }),
  ]);

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'APPLICATION_SUBMITTED',
    description: `${req.user.name} applied to ${job.title}`,
    entityType: 'Application',
    entityId: application._id,
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully',
    data: { application },
  });
});

exports.getMyApplications = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const query = { candidateId: req.user._id };
  if (status && ALLOWED_STATUSES.includes(status)) {
    query.status = status;
  }

  const applications = await Application.find(query)
    .populate({
      path: 'jobId',
      select: 'title jobType workMode location salaryDisplay experienceLevel status applicationDeadline',
    })
    .populate({
      path: 'companyId',
      select: 'name logo location industry verificationStatus',
    })
    .sort({ appliedAt: -1 });

  res.json({
    success: true,
    data: { applications },
  });
});

exports.getApplicationById = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');

  const application = await Application.findById(req.params.id)
    .populate({
      path: 'jobId',
      select:
        'title description jobType workMode location salaryDisplay experienceLevel requiredSkills recruiterId companyId applicationDeadline status',
    })
    .populate('companyId', 'name logo location industry website verificationStatus')
    .populate('candidateId', 'name email phone avatar status')
    .populate('statusHistory.changedBy', 'name role')
    .populate('recruiterNotes.authorId', 'name role');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    application.candidateId?.status &&
    application.candidateId.status !== 'active' &&
    req.user.role !== 'candidate'
  ) {
    throw new ApiError(404, 'Application not found');
  }

  const isCandidateOwner = String(application.candidateId._id) === String(req.user._id);
  const isRecruiterOwner =
    application.jobId && String(application.jobId.recruiterId) === String(req.user._id);

  if (!isCandidateOwner && !isRecruiterOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to view this application');
  }

  const result = application.toObject();
  // Candidates must never see private internal recruiter notes
  if (req.user.role === 'candidate') {
    delete result.recruiterNotes;
  }

  const candidateProfile = await CandidateProfile.findOne({
    userId: application.candidateId._id,
  });

  res.json({
    success: true,
    data: {
      application: result,
      candidateProfile,
    },
  });
});

exports.getJobApplications = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.jobId, 'Job ID');
  const job = await Job.findById(req.params.jobId);

  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  if (String(job.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to view applicants for this job');
  }

  const activeCandidateIds = await getActiveCandidateIds();
  const { status = '', skill = '', minExperience = '' } = req.query;
  const query = { jobId: job._id, candidateId: { $in: activeCandidateIds } };
  if (status && ALLOWED_STATUSES.includes(status)) {
    query.status = status;
  }

  const applications = await Application.find(query)
    .populate('candidateId', 'name email phone avatar')
    .sort({ appliedAt: -1 })
    .lean();

  const candidateIds = applications.map((a) => a.candidateId?._id).filter(Boolean);
  const profiles = await CandidateProfile.find({ userId: { $in: candidateIds } }).lean();
  const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

  let enriched = applications.map((app) => {
    const profile = profileMap.get(String(app.candidateId?._id)) || null;
    return {
      ...app,
      candidateProfile: profile,
    };
  });

  if (skill && skill.trim()) {
    const skillTerm = skill.trim().toLowerCase();
    enriched = enriched.filter((app) =>
      (app.candidateProfile?.skills || []).some((s) => s.toLowerCase().includes(skillTerm))
    );
  }

  if (minExperience !== '') {
    const minExp = Number(minExperience) || 0;
    enriched = enriched.filter(
      (app) => (app.candidateProfile?.totalExperienceYears || 0) >= minExp
    );
  }

  res.json({
    success: true,
    data: { job, applications: enriched },
  });
});

exports.getRecruiterPipelineApplications = asyncHandler(async (req, res) => {
  const recruiterJobs = await Job.find({ recruiterId: req.user._id }).select('_id title');
  const jobIds = recruiterJobs.map((j) => j._id);

  const activeCandidateIds = await getActiveCandidateIds();
  const { jobId = '', status = '', skill = '', minExperience = '' } = req.query;
  const query = { jobId: { $in: jobIds }, candidateId: { $in: activeCandidateIds } };
  if (jobId) {
    ensureValidObjectId(jobId, 'Job ID');
    query.jobId = jobId;
  }
  if (status && ALLOWED_STATUSES.includes(status)) {
    query.status = status;
  }

  const applications = await Application.find(query)
    .populate('jobId', 'title location jobType workMode salaryDisplay')
    .populate('candidateId', 'name email phone avatar')
    .sort({ appliedAt: -1 })
    .lean();

  const candidateIds = applications.map((a) => a.candidateId?._id).filter(Boolean);
  const profiles = await CandidateProfile.find({ userId: { $in: candidateIds } }).lean();
  const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

  let enriched = applications.map((app) => ({
    ...app,
    candidateProfile: profileMap.get(String(app.candidateId?._id)) || null,
  }));

  if (skill && skill.trim()) {
    const skillTerm = skill.trim().toLowerCase();
    enriched = enriched.filter((app) =>
      (app.candidateProfile?.skills || []).some((s) => s.toLowerCase().includes(skillTerm))
    );
  }

  if (minExperience !== '') {
    const minExp = Number(minExperience) || 0;
    enriched = enriched.filter(
      (app) => (app.candidateProfile?.totalExperienceYears || 0) >= minExp
    );
  }

  res.json({
    success: true,
    data: {
      jobs: recruiterJobs,
      applications: enriched,
    },
  });
});

exports.updateApplicationStatus = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');
  const { status, feedback = '', note = '' } = req.body;

  if (!RECRUITER_SETTABLE_STATUSES.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${RECRUITER_SETTABLE_STATUSES.join(', ')}`);
  }

  const application = await Application.findById(req.params.id)
    .populate('jobId', 'title recruiterId')
    .populate('companyId', 'name');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    String(application.jobId.recruiterId) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to update this application');
  }

  if (application.status === 'Withdrawn') {
    throw new ApiError(400, 'Cannot update status for an application withdrawn by the candidate');
  }

  application.status = status;
  if (feedback !== undefined && feedback !== '') {
    application.recruiterFeedback = String(feedback).trim();
  }

  application.statusHistory.push({
    status,
    changedAt: new Date(),
    changedBy: req.user._id,
    note: note || `Status moved to ${status}`,
  });

  await application.save();

  await createNotification({
    userId: application.candidateId,
    title: `Application ${status}`,
    message: `Your application for ${application.jobId.title} at ${application.companyId.name} is now "${status}".`,
    type: 'status',
    link: `/candidate/applications/${application._id}`,
    metadata: { applicationId: application._id, status },
  });

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'APPLICATION_STATUS_UPDATED',
    description: `Updated application status to ${status} for ${application.jobId.title}`,
    entityType: 'Application',
    entityId: application._id,
  });

  res.json({
    success: true,
    message: `Application updated to ${status}`,
    data: { application },
  });
});

exports.addRecruiterNote = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');
  const { note } = req.body;

  if (!note || !String(note).trim()) {
    throw new ApiError(400, 'Note text is required');
  }

  const application = await Application.findById(req.params.id).populate(
    'jobId',
    'recruiterId'
  );
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    String(application.jobId.recruiterId) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to add notes to this application');
  }

  application.recruiterNotes.push({
    note: String(note).trim(),
    authorId: req.user._id,
    createdAt: new Date(),
  });

  await application.save();
  await application.populate('recruiterNotes.authorId', 'name role');

  res.status(201).json({
    success: true,
    message: 'Internal note added',
    data: { recruiterNotes: application.recruiterNotes },
  });
});

exports.issueOfferDetails = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');
  const { salary, joiningDate, employmentType = 'Full-time', notes = '' } = req.body;

  const application = await Application.findById(req.params.id)
    .populate('jobId', 'title recruiterId')
    .populate('companyId', 'name');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    String(application.jobId.recruiterId) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'Only the hiring recruiter can issue an offer letter');
  }

  if (application.status === 'Withdrawn') {
    throw new ApiError(400, 'Cannot issue an offer for a withdrawn application');
  }

  if (application.status === 'Rejected') {
    throw new ApiError(400, 'Cannot issue an offer for a rejected application');
  }

  application.status = 'Selected';
  application.offerDetails = {
    salary: salary || '',
    joiningDate: joiningDate || '',
    employmentType,
    notes,
    issuedAt: new Date(),
    issuedBy: req.user._id,
  };
  application.statusHistory.push({
    status: 'Selected',
    changedAt: new Date(),
    changedBy: req.user._id,
    note: 'Official offer issued',
  });

  await application.save();

  await createNotification({
    userId: application.candidateId,
    title: 'Offer Letter Issued',
    message: `Congratulations! ${application.companyId.name} issued an offer for ${application.jobId.title}.`,
    type: 'status',
    link: `/candidate/applications/${application._id}`,
    metadata: { applicationId: application._id },
  });

  res.json({
    success: true,
    message: 'Offer details saved and candidate marked Selected',
    data: { application },
  });
});

exports.downloadOfferLetter = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');
  const application = await Application.findById(req.params.id)
    .populate('jobId')
    .populate('companyId')
    .populate('candidateId', 'name email');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  const isRecruiterOwner =
    application.jobId && String(application.jobId.recruiterId) === String(req.user._id);
  const isSelectedCandidate =
    String(application.candidateId._id) === String(req.user._id) &&
    application.status === 'Selected';

  if (!isRecruiterOwner && !isSelectedCandidate && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to download this offer letter');
  }

  if (application.status !== 'Selected') {
    throw new ApiError(400, 'Offer letters can only be generated for Selected candidates');
  }

  const recruiter = await Company.findById(application.companyId._id).populate(
    'recruiterId',
    'name'
  );

  streamOfferLetterPdf(res, {
    application,
    candidate: application.candidateId,
    job: application.jobId,
    company: application.companyId,
    recruiter: recruiter?.recruiterId || req.user,
  });
});

exports.withdrawApplication = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Application ID');
  const reason = req.body?.reason ? String(req.body.reason).trim() : '';

  const application = await Application.findById(req.params.id)
    .populate('jobId', 'title recruiterId')
    .populate('companyId', 'name');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (String(application.candidateId) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only withdraw your own application');
  }

  if (application.status === 'Withdrawn') {
    throw new ApiError(400, 'This application has already been withdrawn');
  }

  if (!WITHDRAWABLE_STAGES.includes(application.status)) {
    throw new ApiError(
      400,
      `Application withdrawal is disabled once the stage reaches "${application.status}". Please contact the recruiter if you cannot proceed.`
    );
  }

  const now = new Date();
  application.status = 'Withdrawn';
  application.withdrawnAt = now;
  application.withdrawalReason = reason;
  application.statusHistory.push({
    status: 'Withdrawn',
    changedAt: now,
    changedBy: req.user._id,
    note: reason ? `Withdrawn by candidate: ${reason}` : 'Application withdrawn by candidate',
  });

  await application.save();

  const activeCount = await Application.countDocuments({
    jobId: application.jobId._id || application.jobId,
    status: { $ne: 'Withdrawn' },
  });
  await Job.findByIdAndUpdate(application.jobId._id || application.jobId, {
    applicationsCount: activeCount,
  });

  if (application.jobId?.recruiterId) {
    await createNotification({
      userId: application.jobId.recruiterId,
      title: 'Application Withdrawn',
      message: `${req.user.name} withdrew their application for ${application.jobId.title}.`,
      type: 'application',
      link: `/recruiter/jobs/${application.jobId._id}/applicants`,
      metadata: { applicationId: application._id, jobId: application.jobId._id },
    });
  }

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'APPLICATION_WITHDRAWN',
    description: `${req.user.name} withdrew application for ${application.jobId?.title || 'job'}`,
    entityType: 'Application',
    entityId: application._id,
  });

  res.json({
    success: true,
    message: 'Application withdrawn successfully',
    data: { application },
  });
});
