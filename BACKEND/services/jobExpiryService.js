const Job = require('../models/Job');
const { createNotification } = require('./notificationService');
const { logActivity } = require('./activityService');

/**
 * Automatically closes any Active/Open job whose applicationDeadline is before today.
 * Notifies the owning recruiter once per job when transitioning to Closed.
 */
const closeExpiredJobs = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const expiredJobs = await Job.find({
    status: 'Active',
    applicationDeadline: { $lt: startOfToday },
  }).select('_id title recruiterId');

  if (expiredJobs.length === 0) return 0;

  const ids = expiredJobs.map((j) => j._id);
  await Job.updateMany({ _id: { $in: ids }, status: 'Active' }, { status: 'Closed' });

  await Promise.all(
    expiredJobs.map((job) =>
      createNotification({
        userId: job.recruiterId,
        title: 'Job Posting Auto-Closed',
        message: `Your job "${job.title}" was automatically closed because its application deadline passed.`,
        type: 'job',
        link: '/recruiter/jobs',
        metadata: { jobId: job._id },
      })
    )
  );

  await Promise.all(
    expiredJobs
      .filter((job) => Boolean(job.recruiterId))
      .map((job) =>
        logActivity({
          userId: job.recruiterId,
          userRole: 'recruiter',
          action: 'JOB_AUTO_CLOSED',
          description: `Auto-closed expired job "${job.title}"`,
          entityType: 'Job',
          entityId: job._id,
        })
      )
  );

  return expiredJobs.length;
};

module.exports = { closeExpiredJobs };
