const Report = require('../models/Report');
const Job = require('../models/Job');
const User = require('../models/User');
const Company = require('../models/Company');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId } = require('../utils/validators');
const { logActivity } = require('../services/activityService');

exports.createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details = '' } = req.body;
  ensureValidObjectId(targetId, 'Target ID');

  if (!['Job', 'User', 'Company'].includes(targetType)) {
    throw new ApiError(400, 'targetType must be Job, User, or Company');
  }

  if (!reason || !String(reason).trim()) {
    throw new ApiError(400, 'Please provide a reason for the report');
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason: String(reason).trim(),
    details: String(details).trim(),
  });

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'REPORT_CREATED',
    description: `Reported ${targetType} (${reason})`,
    entityType: 'Report',
    entityId: report._id,
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted for administrator review',
    data: { report },
  });
});

exports.listReports = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const query = status ? { status } : {};

  const reports = await Report.find(query)
    .populate('reporterId', 'name email role')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  // Enrich target labels for clear admin triage
  const enriched = await Promise.all(
    reports.map(async (r) => {
      let targetLabel = String(r.targetId);
      if (r.targetType === 'Job') {
        const job = await Job.findById(r.targetId).select('title status');
        if (job) targetLabel = `${job.title} (${job.status})`;
      } else if (r.targetType === 'User') {
        const user = await User.findById(r.targetId).select('name email status');
        if (user) targetLabel = `${user.name} (${user.email})`;
      } else if (r.targetType === 'Company') {
        const comp = await Company.findById(r.targetId).select('name verificationStatus');
        if (comp) targetLabel = `${comp.name} (${comp.verificationStatus})`;
      }
      return { ...r, targetLabel };
    })
  );

  res.json({
    success: true,
    data: { reports: enriched },
  });
});

exports.updateReportStatus = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Report ID');
  const { status, adminNotes = '', removeTargetJob = false } = req.body;

  if (!['Open', 'Reviewed', 'Resolved', 'Dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status');
  }

  const report = await Report.findById(req.params.id);
  if (!report) {
    throw new ApiError(404, 'Report not found');
  }

  report.status = status;
  report.adminNotes = adminNotes;
  report.resolvedBy = req.user._id;
  report.resolvedAt = new Date();
  await report.save();

  if (removeTargetJob && report.targetType === 'Job') {
    await Job.findByIdAndUpdate(report.targetId, {
      status: 'Rejected',
      moderationNotes: `Removed following report: ${report.reason}`,
    });
  }

  await logActivity({
    userId: req.user._id,
    userRole: 'admin',
    action: 'REPORT_UPDATED',
    description: `Marked report as ${status}`,
    entityType: 'Report',
    entityId: report._id,
  });

  res.json({
    success: true,
    message: `Report marked as ${status}`,
    data: { report },
  });
});
