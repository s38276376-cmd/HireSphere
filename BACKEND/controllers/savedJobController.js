const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId } = require('../utils/validators');
const { closeExpiredJobs } = require('../services/jobExpiryService');

exports.getSavedJobs = asyncHandler(async (req, res) => {
  await closeExpiredJobs();
  const saved = await SavedJob.find({ userId: req.user._id })
    .populate({
      path: 'jobId',
      populate: { path: 'companyId', select: 'name logo location industry verificationStatus' },
    })
    .sort({ createdAt: -1 });

  const cleanSaved = saved.filter((item) => item.jobId !== null && item.jobId.status === 'Active');

  res.json({
    success: true,
    data: { savedJobs: cleanSaved },
  });
});

exports.saveJob = asyncHandler(async (req, res) => {
  const { jobId } = req.body;
  ensureValidObjectId(jobId, 'Job ID');

  const job = await Job.findById(jobId);
  if (!job) {
    throw new ApiError(404, 'Job not found');
  }

  const existing = await SavedJob.findOne({ userId: req.user._id, jobId });
  if (existing) {
    throw new ApiError(409, 'Job is already saved in your wishlist');
  }

  const savedJob = await SavedJob.create({
    userId: req.user._id,
    jobId,
  });

  res.status(201).json({
    success: true,
    message: 'Job saved to wishlist',
    data: { savedJob },
  });
});

exports.removeSavedJob = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.jobId, 'Job ID');
  const removed = await SavedJob.findOneAndDelete({
    userId: req.user._id,
    jobId: req.params.jobId,
  });

  if (!removed) {
    throw new ApiError(404, 'Saved job entry not found');
  }

  res.json({
    success: true,
    message: 'Job removed from saved list',
  });
});
