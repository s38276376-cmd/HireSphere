const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const ActivityLog = require('../models/ActivityLog');
const Company = require('../models/Company');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { closeExpiredJobs } = require('../services/jobExpiryService');
const { getActiveCandidateIds } = require('../services/accountLifecycleService');
const { isValidGoogleMeetUrl } = require('../services/googleCalendarService');

exports.getPublicStats = asyncHandler(async (_req, res) => {
  await closeExpiredJobs();
  const activeCandidateIds = await getActiveCandidateIds();

  const [activeJobs, verifiedCompanies, totalCandidates, totalApplications, totalInterviews] =
    await Promise.all([
      Job.countDocuments({
        status: 'Active',
        applicationDeadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      Company.countDocuments({ verificationStatus: 'verified', isCuratedProfile: { $ne: true } }),
      User.countDocuments({ role: 'candidate', status: 'active' }),
      Application.countDocuments({ candidateId: { $in: activeCandidateIds } }),
      Interview.countDocuments({ candidateId: { $in: activeCandidateIds } }),
    ]);

  res.json({
    success: true,
    data: {
      activeJobs,
      verifiedCompanies,
      totalCandidates,
      totalApplications,
      totalInterviews,
    },
  });
});

exports.getRecruiterAnalytics = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const recruiterId = req.user._id;
  const activeCandidateIds = await getActiveCandidateIds();

  const [
    recruiterJobs,
    activeJobsCount,
    totalJobsCount,
    stageBreakdown,
    applicationsPerJob,
    upcomingInterviewsCount,
    totalInterviewsCount,
    recentActivities,
  ] = await Promise.all([
    Job.find({ recruiterId }).select('_id title status'),
    Job.countDocuments({ recruiterId, status: 'Active' }),
    Job.countDocuments({ recruiterId }),
    Application.aggregate([
      { $match: { candidateId: { $in: activeCandidateIds } } },
      {
        $lookup: {
          from: 'jobs',
          localField: 'jobId',
          foreignField: '_id',
          as: 'job',
        },
      },
      { $unwind: '$job' },
      { $match: { 'job.recruiterId': recruiterId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { candidateId: { $in: activeCandidateIds } } },
      {
        $lookup: {
          from: 'jobs',
          localField: 'jobId',
          foreignField: '_id',
          as: 'job',
        },
      },
      { $unwind: '$job' },
      { $match: { 'job.recruiterId': recruiterId } },
      {
        $group: {
          _id: '$job._id',
          title: { $first: '$job.title' },
          status: { $first: '$job.status' },
          totalApplications: { $sum: 1 },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
          aptitudeRound: {
            $sum: { $cond: [{ $eq: ['$status', 'Aptitude Round'] }, 1, 0] },
          },
          technicalRound: {
            $sum: { $cond: [{ $eq: ['$status', 'Technical Round'] }, 1, 0] },
          },
          interviewed: {
            $sum: { $cond: [{ $eq: ['$status', 'Interview Scheduled'] }, 1, 0] },
          },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] },
          },
          withdrawn: {
            $sum: { $cond: [{ $eq: ['$status', 'Withdrawn'] }, 1, 0] },
          },
        },
      },
      { $sort: { totalApplications: -1 } },
    ]),
    Interview.countDocuments({
      recruiterId,
      candidateId: { $in: activeCandidateIds },
      status: { $in: ['Scheduled', 'Rescheduled'] },
      date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    }),
    Interview.countDocuments({
      recruiterId,
      candidateId: { $in: activeCandidateIds },
    }),
    ActivityLog.find({ userId: recruiterId })
      .sort({ timestamp: -1 })
      .limit(10),
  ]);

  const byStatus = Object.fromEntries(stageBreakdown.map((s) => [s._id, s.count]));
  const totalApplications = Object.values(byStatus).reduce((acc, v) => acc + v, 0);
  const shortlistedCount = byStatus.Shortlisted || 0;
  const aptitudeRoundCount = byStatus['Aptitude Round'] || 0;
  const technicalRoundCount = byStatus['Technical Round'] || 0;
  const rejectedCount = byStatus.Rejected || 0;
  const withdrawnCount = byStatus.Withdrawn || 0;
  const selectedCount = byStatus.Selected || 0;
  const activePoolCount = Math.max(0, totalApplications - withdrawnCount);
  const selectionRate =
    activePoolCount > 0 ? Math.round((selectedCount / activePoolCount) * 100) : 0;

  res.json({
    success: true,
    data: {
      summary: {
        activeJobs: activeJobsCount,
        totalJobs: totalJobsCount,
        totalApplications,
        shortlistedCandidates: shortlistedCount,
        aptitudeRoundCandidates: aptitudeRoundCount,
        technicalRoundCandidates: technicalRoundCount,
        rejectedCandidates: rejectedCount,
        withdrawnCandidates: withdrawnCount,
        interviewsScheduled: upcomingInterviewsCount,
        totalInterviews: totalInterviewsCount,
        selectedCandidates: selectedCount,
        selectionRate,
      },
      applicationsByStatus: byStatus,
      applicationsPerJob,
      recruiterJobsCount: recruiterJobs.length,
      recentActivities,
    },
  });
});

exports.getCandidateDashboardStats = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const candidateId = req.user._id;

  const [applicationsByStatus, upcomingInterviews] = await Promise.all([
    Application.aggregate([
      { $match: { candidateId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Interview.find({
      candidateId,
      status: { $in: ['Scheduled', 'Rescheduled'] },
      date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    })
      .populate({
        path: 'jobId',
        select: 'title companyId',
        populate: { path: 'companyId', select: 'name logo' },
      })
      .sort({ date: 1, time: 1 })
      .limit(5)
      .lean(),
  ]);

  const sanitizedInterviews = upcomingInterviews.map((iv) => {
    const online = iv.interviewType === 'Video' || iv.interviewType === 'Technical Panel';
    const valid = online && isValidGoogleMeetUrl(iv.meetingLink);
    return {
      ...iv,
      meetingLink: valid ? iv.meetingLink : '',
      hasValidMeetLink: valid,
      meetingStatus: online
        ? valid
          ? 'Meet Link Ready'
          : iv.meetingLink
          ? 'Invalid Link'
          : iv.meetingStatus || 'Pending Connection'
        : iv.interviewType,
    };
  });

  const statusMap = Object.fromEntries(applicationsByStatus.map((s) => [s._id, s.count]));
  const totalApplications = Object.values(statusMap).reduce((sum, n) => sum + n, 0);

  res.json({
    success: true,
    data: {
      totalApplications,
      applicationsByStatus: statusMap,
      upcomingInterviews: sanitizedInterviews,
    },
  });
});
