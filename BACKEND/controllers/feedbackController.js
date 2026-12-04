const InterviewFeedback = require('../models/InterviewFeedback');
const Interview = require('../models/Interview');
const Application = require('../models/Application');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId } = require('../utils/validators');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const {
  RECOMMENDATIONS,
  resolveStageName,
  validateStageRatings,
} = require('../config/interviewStages');

exports.submitFeedback = asyncHandler(async (req, res) => {
  const {
    interviewId,
    ratings,
    comments,
    recommendation,
    finalDecision = 'Pending',
  } = req.body;

  ensureValidObjectId(interviewId, 'Interview ID');
  if (!ratings || !comments || !String(comments).trim()) {
    throw new ApiError(400, 'Evaluation ratings and comments are required');
  }

  const interview = await Interview.findById(interviewId).populate('jobId', 'title companyId');
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (String(interview.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to submit feedback for this interview');
  }

  if (interview.status === 'Cancelled') {
    throw new ApiError(400, 'Cannot submit feedback for a cancelled interview');
  }

  const existingFeedback = await InterviewFeedback.findOne({ interviewId: interview._id });
  if (existingFeedback) {
    throw new ApiError(409, 'Evaluation feedback has already been submitted for this interview stage');
  }

  const stage = interview.stage || resolveStageName(interview.round);
  const { sanitizedRatings } = validateStageRatings(stage, ratings);

  let storedRecommendation = null;
  if (stage === 'HR Interview') {
    if (!recommendation || !RECOMMENDATIONS.includes(recommendation)) {
      throw new ApiError(
        400,
        `Recommendation is required for the HR Interview stage (${RECOMMENDATIONS.join(', ')})`
      );
    }
    storedRecommendation = recommendation;
  } else if (recommendation !== undefined && recommendation !== null && recommendation !== '') {
    throw new ApiError(
      400,
      'Hiring recommendation is only allowed during the HR Interview stage'
    );
  }

  const storedFinalDecision =
    stage === 'HR Interview'
      ? finalDecision
      : finalDecision === 'Selected' || finalDecision === 'Rejected'
      ? 'Next Round'
      : finalDecision;

  const feedback = await InterviewFeedback.create({
    interviewId: interview._id,
    applicationId: interview.applicationId,
    interviewerId: req.user._id,
    evaluatorName: req.user.name,
    stage,
    ratings: sanitizedRatings,
    comments: String(comments).trim(),
    recommendation: storedRecommendation,
    finalDecision: storedFinalDecision,
  });

  if (interview.status !== 'Completed') {
    interview.stage = stage;
    interview.status = 'Completed';
    await interview.save();
  }

  // Only finalize hire/rejection decision on HR Interview evaluation
  if (
    stage === 'HR Interview' &&
    (storedFinalDecision === 'Selected' || storedFinalDecision === 'Rejected')
  ) {
    const application = await Application.findById(interview.applicationId);
    if (application) {
      application.status = storedFinalDecision;
      application.recruiterFeedback = String(comments).trim();
      application.statusHistory.push({
        status: storedFinalDecision,
        changedAt: new Date(),
        changedBy: req.user._id,
        note: `Final HR interview decision: ${storedFinalDecision} (Score: ${feedback.totalScore}/100)`,
      });
      await application.save();

      await createNotification({
        userId: application.candidateId,
        title: `Application ${storedFinalDecision}`,
        message: `Following your HR interview for ${interview.jobId.title}, your application status is now "${storedFinalDecision}".`,
        type: 'status',
        link: `/candidate/applications/${application._id}`,
        metadata: { applicationId: application._id, status: storedFinalDecision },
      });
    }
  }

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'FEEDBACK_SUBMITTED',
    description: `Submitted ${stage} evaluation (${feedback.totalScore}/100${
      storedRecommendation ? ` — ${storedRecommendation}` : ''
    })`,
    entityType: 'Feedback',
    entityId: feedback._id,
  });

  res.status(201).json({
    success: true,
    message: 'Interview feedback submitted',
    data: { feedback },
  });
});

exports.getFeedbackByInterview = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.interviewId, 'Interview ID');
  const interview = await Interview.findById(req.params.interviewId)
    .populate('candidateId', 'status')
    .lean();

  if (
    interview &&
    req.user.role !== 'candidate' &&
    interview.candidateId?.status &&
    interview.candidateId.status !== 'active'
  ) {
    return res.json({ success: true, data: { feedback: [] } });
  }

  const feedbackList = await InterviewFeedback.find({ interviewId: req.params.interviewId })
    .populate('interviewerId', 'name email')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { feedback: feedbackList },
  });
});

exports.getFeedbackByApplication = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.applicationId, 'Application ID');
  const application = await Application.findById(req.params.applicationId)
    .populate('candidateId', 'status')
    .lean();

  if (
    application &&
    req.user.role !== 'candidate' &&
    application.candidateId?.status &&
    application.candidateId.status !== 'active'
  ) {
    return res.json({ success: true, data: { feedback: [] } });
  }

  const feedbackList = await InterviewFeedback.find({
    applicationId: req.params.applicationId,
  })
    .populate('interviewId', 'stage round date time interviewType')
    .populate('interviewerId', 'name email')
    .sort({ createdAt: 1 });

  res.json({
    success: true,
    data: { feedback: feedbackList },
  });
});
