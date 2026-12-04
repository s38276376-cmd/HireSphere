const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');

const getActiveCandidateIds = async () =>
  User.find({ role: 'candidate', status: 'active' }).distinct('_id');

const recalculateJobsApplicationCount = async (jobIds = []) => {
  const uniqueIds = [...new Set(jobIds.map((id) => String(id)).filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const activeCandidateIds = await getActiveCandidateIds();

  await Promise.all(
    uniqueIds.map(async (jobId) => {
      const count = await Application.countDocuments({
        jobId,
        candidateId: { $in: activeCandidateIds },
      });
      await Job.findByIdAndUpdate(jobId, { applicationsCount: count });
    })
  );
};

const handleAccountDeactivationSideEffects = async (user) => {
  if (!user) return;
  if (user.role === 'recruiter') {
    await Job.updateMany(
      { recruiterId: user._id, status: { $ne: 'Closed' } },
      { status: 'Closed' }
    );
  } else if (user.role === 'candidate') {
    const jobIds = await Application.find({ candidateId: user._id }).distinct('jobId');
    await recalculateJobsApplicationCount(jobIds);
  }
};

const handleAccountReactivationSideEffects = async (user) => {
  if (!user) return;
  if (user.role === 'candidate') {
    const jobIds = await Application.find({ candidateId: user._id }).distinct('jobId');
    await recalculateJobsApplicationCount(jobIds);
  }
};

module.exports = {
  getActiveCandidateIds,
  recalculateJobsApplicationCount,
  handleAccountDeactivationSideEffects,
  handleAccountReactivationSideEffects,
};
