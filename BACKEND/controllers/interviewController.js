const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const Application = require('../models/Application');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { ensureValidObjectId } = require('../utils/validators');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { buildGoogleCalendarUrl, buildIcsContent } = require('../services/calendarService');
const {
  isValidGoogleMeetUrl,
  createGoogleMeetInterviewEvent,
  attachMeetToExistingEventOrCreate,
  updateGoogleMeetInterviewEvent,
  cancelGoogleMeetInterviewEvent,
} = require('../services/googleCalendarService');
const { getActiveCandidateIds } = require('../services/accountLifecycleService');
const { INTERVIEW_STAGES, resolveStageName } = require('../config/interviewStages');

const isOnlineMeetType = (type) => type === 'Video' || type === 'Technical Panel';

const sanitizeInterviewForResponse = (iv) => {
  if (!iv) return iv;
  const obj = typeof iv.toObject === 'function' ? iv.toObject() : { ...iv };
  const online = isOnlineMeetType(obj.interviewType);
  const validUrl = online && isValidGoogleMeetUrl(obj.meetingLink);

  if (obj.status === 'Cancelled') {
    return {
      ...obj,
      meetingLink: '',
      hasValidMeetLink: false,
      meetingStatus: 'Cancelled',
    };
  }

  if (online) {
    if (!validUrl) {
      const hadRawUrl = Boolean(obj.meetingLink && String(obj.meetingLink).trim());
      return {
        ...obj,
        meetingLink: '',
        hasValidMeetLink: false,
        meetingStatus: hadRawUrl
          ? 'Invalid Link'
          : obj.meetingStatus === 'Conference Pending'
          ? 'Conference Pending'
          : 'Pending Connection',
      };
    }
    return {
      ...obj,
      hasValidMeetLink: true,
      meetingStatus: 'Meet Link Ready',
    };
  }

  return {
    ...obj,
    hasValidMeetLink: false,
    meetingStatus: obj.interviewType === 'In-Person' ? 'In-Person' : 'Phone',
  };
};

const validateDateAndTime = (dateStr, timeStr) => {
  const parsedDate = new Date(dateStr);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'Please provide a valid interview date');
  }
  if (!timeStr || !/^\d{1,2}:\d{2}/.test(String(timeStr).trim())) {
    throw new ApiError(400, 'Please provide a valid interview time (e.g. 14:30)');
  }
};

exports.scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    stage,
    round,
    date,
    time,
    durationMinutes = 45,
    interviewType = 'Video',
    meetingLink = '',
    location = '',
    interviewerName = '',
    interviewerEmail = '',
    notes = '',
  } = req.body;

  ensureValidObjectId(applicationId, 'Application ID');
  validateDateAndTime(date, time);

  const rawStage = stage || round || 'Aptitude Evaluation';
  const selectedStage = INTERVIEW_STAGES.includes(String(rawStage).trim())
    ? String(rawStage).trim()
    : null;

  if (!selectedStage) {
    throw new ApiError(
      400,
      `Interview stage must be one of: ${INTERVIEW_STAGES.join(', ')}`
    );
  }

  if (interviewType === 'In-Person' && !location) {
    throw new ApiError(400, 'Physical location is required for In-Person interviews');
  }

  const application = await Application.findById(applicationId)
    .populate('jobId', 'title recruiterId companyId')
    .populate('companyId', 'name')
    .populate('candidateId', 'name email status');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (application.status === 'Withdrawn' || application.status === 'Rejected') {
    throw new ApiError(
      400,
      `Cannot schedule an interview for an application marked "${application.status}".`
    );
  }

  if (application.candidateId?.status && application.candidateId.status !== 'active') {
    throw new ApiError(400, 'Cannot schedule an interview for a deactivated candidate account');
  }

  if (
    String(application.jobId.recruiterId) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You are not authorized to schedule interviews for this application');
  }

  const existingInterviews = await Interview.find({
    applicationId: application._id,
    status: { $ne: 'Cancelled' },
  }).lean();

  const duplicateStage = existingInterviews.find(
    (iv) => (iv.stage || resolveStageName(iv.round)) === selectedStage
  );
  if (duplicateStage) {
    throw new ApiError(
      409,
      `"${selectedStage}" is already scheduled or completed for this application.`
    );
  }

  const stageIdx = INTERVIEW_STAGES.indexOf(selectedStage);
  if (stageIdx > 0) {
    const prevStage = INTERVIEW_STAGES[stageIdx - 1];
    const prevInterview = existingInterviews.find(
      (iv) => (iv.stage || resolveStageName(iv.round)) === prevStage
    );
    const prevFeedback = prevInterview
      ? await InterviewFeedback.findOne({ interviewId: prevInterview._id }).lean()
      : null;

    if (!prevInterview || prevInterview.status !== 'Completed' || !prevFeedback) {
      throw new ApiError(
        400,
        `Please complete "${prevStage}" and submit its evaluation scorecard before scheduling "${selectedStage}".`
      );
    }
  }

  const finalRoundLabel =
    round && String(round).trim() ? String(round).trim() : selectedStage;

  let resolvedMeetingLink = '';
  let resolvedGoogleEventId = '';
  let resolvedConferenceRequestId = '';
  let resolvedMeetingStatus =
    interviewType === 'In-Person' ? 'In-Person' : interviewType === 'Phone' ? 'Phone' : 'Pending Connection';
  let calendarEventUrl = '';

  if (isOnlineMeetType(interviewType)) {
    const calendarOwnerId =
      req.user.role === 'admin' && application.jobId.recruiterId
        ? application.jobId.recruiterId
        : req.user._id;

    const googleMeetResult = await createGoogleMeetInterviewEvent({
      userId: calendarOwnerId,
      summary: `${application.jobId.title} — ${selectedStage} (${application.companyId.name})`,
      description: `HireSphere Interview\nCandidate: ${application.candidateId.name} (${application.candidateId.email})\nRole: ${application.jobId.title}\nRound: ${finalRoundLabel}\n${notes || ''}`,
      date,
      time,
      durationMinutes: Number(durationMinutes) || 45,
      attendeeEmails: [
        application.candidateId.email,
        interviewerEmail || req.user.email,
      ],
    });

    if (!isValidGoogleMeetUrl(googleMeetResult.meetingLink)) {
      throw new ApiError(
        502,
        'Google Calendar returned an invalid Meet URL. Interview was not scheduled.'
      );
    }

    const reused = await Interview.findOne({
      meetingLink: googleMeetResult.meetingLink,
    }).lean();
    if (reused) {
      throw new ApiError(
        409,
        'Duplicate conference link detected. Please retry scheduling to generate a unique Meet conference.'
      );
    }

    resolvedMeetingLink = googleMeetResult.meetingLink;
    resolvedGoogleEventId = googleMeetResult.googleEventId;
    resolvedConferenceRequestId = googleMeetResult.conferenceRequestId || '';
    resolvedMeetingStatus = 'Meet Link Ready';
    calendarEventUrl = googleMeetResult.calendarEventUrl || '';
  } else {
    calendarEventUrl = buildGoogleCalendarUrl({
      title: `${application.jobId.title} — ${selectedStage} (${application.companyId.name})`,
      description: `HireSphere Interview for ${application.candidateId.name}. ${notes}`,
      location: interviewType === 'In-Person' ? location : 'Phone Call',
      date,
      time,
      durationMinutes: Number(durationMinutes) || 45,
    });
  }

  const interview = await Interview.create({
    applicationId: application._id,
    jobId: application.jobId._id,
    candidateId: application.candidateId._id,
    recruiterId: req.user._id,
    interviewerId: req.user._id,
    interviewerName: interviewerName || req.user.name,
    interviewerEmail: interviewerEmail || req.user.email,
    stage: selectedStage,
    round: finalRoundLabel,
    date: new Date(date),
    time: String(time).trim(),
    durationMinutes: Number(durationMinutes) || 45,
    interviewType,
    meetingLink: resolvedMeetingLink,
    googleEventId: resolvedGoogleEventId,
    conferenceRequestId: resolvedConferenceRequestId,
    meetingStatus: resolvedMeetingStatus,
    location: interviewType === 'In-Person' ? location : '',
    notes,
    status: 'Scheduled',
    calendarEventUrl,
  });

  if (application.status !== 'Interview Scheduled') {
    application.status = 'Interview Scheduled';
    application.statusHistory.push({
      status: 'Interview Scheduled',
      changedAt: new Date(),
      changedBy: req.user._id,
      note: `${selectedStage} scheduled for ${new Date(date).toLocaleDateString()} at ${time}`,
    });
    await application.save();
  }

  await createNotification({
    userId: application.candidateId._id,
    title: 'Interview Scheduled',
    message: `Your ${selectedStage} for ${application.jobId.title} at ${application.companyId.name} is scheduled on ${new Date(
      date
    ).toLocaleDateString()} at ${time}.`,
    type: 'interview',
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id, applicationId: application._id },
  });

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'INTERVIEW_SCHEDULED',
    description: `Scheduled ${selectedStage} for ${application.candidateId.name}`,
    entityType: 'Interview',
    entityId: interview._id,
  });

  res.status(201).json({
    success: true,
    message: 'Interview scheduled successfully',
    data: { interview },
  });
});

exports.getMyInterviews = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'candidate'
      ? { candidateId: req.user._id }
      : req.user.role === 'recruiter'
      ? { recruiterId: req.user._id }
      : {};

  if (req.user.role === 'recruiter' || req.user.role === 'admin') {
    const activeCandidateIds = await getActiveCandidateIds();
    filter.candidateId = { $in: activeCandidateIds };
  }

  const interviews = await Interview.find(filter)
    .populate({
      path: 'jobId',
      select: 'title location jobType companyId',
      populate: { path: 'companyId', select: 'name logo location' },
    })
    .populate('candidateId', 'name email phone avatar')
    .populate('recruiterId', 'name email')
    .populate('applicationId', 'status matchScore')
    .sort({ date: 1, time: 1 })
    .lean();

  const interviewIds = interviews.map((iv) => iv._id);
  const feedbacks = await InterviewFeedback.find({ interviewId: { $in: interviewIds } }).lean();
  const feedbackMap = new Map(feedbacks.map((fb) => [String(fb.interviewId), fb]));

  const enriched = interviews.map((iv) => ({
    ...sanitizeInterviewForResponse(iv),
    stage: iv.stage || resolveStageName(iv.round),
    feedback: feedbackMap.get(String(iv._id)) || null,
  }));

  res.json({
    success: true,
    data: { interviews: enriched },
  });
});

exports.getApplicationInterviews = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.applicationId, 'Application ID');
  const application = await Application.findById(req.params.applicationId)
    .populate('candidateId', 'status')
    .lean();

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    req.user.role !== 'candidate' &&
    application.candidateId?.status &&
    application.candidateId.status !== 'active'
  ) {
    return res.json({ success: true, data: { interviews: [] } });
  }

  const interviews = await Interview.find({ applicationId: req.params.applicationId })
    .populate('interviewerId', 'name email')
    .sort({ date: 1 })
    .lean();

  const feedbacks = await InterviewFeedback.find({
    applicationId: req.params.applicationId,
  }).lean();
  const feedbackMap = new Map(feedbacks.map((fb) => [String(fb.interviewId), fb]));

  const enriched = interviews.map((iv) => ({
    ...sanitizeInterviewForResponse(iv),
    stage: iv.stage || resolveStageName(iv.round),
    feedback: feedbackMap.get(String(iv._id)) || null,
  }));

  res.json({
    success: true,
    data: { interviews: enriched },
  });
});

exports.rescheduleInterview = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Interview ID');
  const { date, time, meetingLink, location, notes, interviewType } = req.body;

  const interview = await Interview.findById(req.params.id)
    .populate('jobId', 'title companyId')
    .populate('candidateId', 'name email');

  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (String(interview.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to reschedule this interview');
  }

  if (date || time) {
    validateDateAndTime(date || interview.date, time || interview.time);
  }

  if (date) interview.date = new Date(date);
  if (time) interview.time = String(time).trim();
  if (interviewType) interview.interviewType = interviewType;
  if (location !== undefined) interview.location = location;
  if (notes !== undefined) interview.notes = notes;
  interview.status = 'Rescheduled';

  if (isOnlineMeetType(interview.interviewType)) {
    const calendarOwnerId = interview.recruiterId || req.user._id;
    const summaryText = `${interview.jobId.title} — ${interview.round} (Rescheduled)`;
    const descriptionText = `HireSphere Interview. ${interview.notes || ''}`;

    if (interview.googleEventId && isValidGoogleMeetUrl(interview.meetingLink)) {
      const updated = await updateGoogleMeetInterviewEvent({
        userId: calendarOwnerId,
        googleEventId: interview.googleEventId,
        summary: summaryText,
        description: descriptionText,
        date: interview.date,
        time: interview.time,
        durationMinutes: interview.durationMinutes,
      });
      if (updated?.meetingLink && isValidGoogleMeetUrl(updated.meetingLink)) {
        interview.meetingLink = updated.meetingLink;
      }
      if (updated?.calendarEventUrl) interview.calendarEventUrl = updated.calendarEventUrl;
      interview.meetingStatus = isValidGoogleMeetUrl(interview.meetingLink)
        ? 'Meet Link Ready'
        : 'Invalid Link';
    } else {
      const attached = await attachMeetToExistingEventOrCreate({
        userId: calendarOwnerId,
        existingGoogleEventId: interview.googleEventId || '',
        summary: summaryText,
        description: descriptionText,
        date: interview.date,
        time: interview.time,
        durationMinutes: interview.durationMinutes,
        attendeeEmails: [interview.candidateId?.email, interview.interviewerEmail].filter(Boolean),
      });
      if (!isValidGoogleMeetUrl(attached.meetingLink)) {
        throw new ApiError(502, 'Google Calendar did not return a valid Meet URL.');
      }
      interview.googleEventId = attached.googleEventId;
      interview.conferenceRequestId = attached.conferenceRequestId || interview.conferenceRequestId;
      interview.meetingLink = attached.meetingLink;
      interview.calendarEventUrl = attached.calendarEventUrl || '';
      interview.meetingStatus = 'Meet Link Ready';
    }
  } else {
    interview.meetingLink = '';
    interview.meetingStatus = interview.interviewType === 'In-Person' ? 'In-Person' : 'Phone';
    interview.calendarEventUrl = buildGoogleCalendarUrl({
      title: `${interview.jobId.title} — ${interview.round} (Rescheduled)`,
      description: `HireSphere Interview. ${interview.notes || ''}`,
      location: interview.interviewType === 'In-Person' ? interview.location : 'Phone Call',
      date: interview.date,
      time: interview.time,
      durationMinutes: interview.durationMinutes,
    });
  }

  await interview.save();

  await createNotification({
    userId: interview.candidateId._id,
    title: 'Interview Rescheduled',
    message: `Your ${interview.round} for ${interview.jobId.title} was rescheduled to ${new Date(
      interview.date
    ).toLocaleDateString()} at ${interview.time}.`,
    type: 'interview',
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id },
  });

  res.json({
    success: true,
    message: 'Interview rescheduled successfully',
    data: { interview: sanitizeInterviewForResponse(interview) },
  });
});

exports.regenerateInterviewMeet = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Interview ID');

  const interview = await Interview.findById(req.params.id)
    .populate({
      path: 'jobId',
      select: 'title companyId recruiterId',
      populate: { path: 'companyId', select: 'name' },
    })
    .populate('candidateId', 'name email');

  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (String(interview.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to regenerate Meet link for this interview');
  }

  if (interview.status === 'Cancelled') {
    throw new ApiError(400, 'Cannot generate a Meet link for a cancelled interview');
  }

  if (!isOnlineMeetType(interview.interviewType)) {
    throw new ApiError(
      400,
      `Google Meet links apply only to Video or Technical Panel interviews (current type: ${interview.interviewType})`
    );
  }

  if (interview.googleEventId && isValidGoogleMeetUrl(interview.meetingLink)) {
    return res.json({
      success: true,
      message: 'Existing verified Google Meet link retained (no duplicate event created).',
      data: { interview: sanitizeInterviewForResponse(interview) },
    });
  }

  const calendarOwnerId =
    req.user.role === 'admin' && interview.recruiterId ? interview.recruiterId : req.user._id;
  const companyName = interview.jobId?.companyId?.name || 'HireSphere';

  const result = await attachMeetToExistingEventOrCreate({
    userId: calendarOwnerId,
    existingGoogleEventId: interview.googleEventId || '',
    summary: `${interview.jobId?.title || 'Interview'} — ${interview.round} (${companyName})`,
    description: `HireSphere Interview\nCandidate: ${interview.candidateId?.name || ''}\nRound: ${interview.round}\n${interview.notes || ''}`,
    date: interview.date,
    time: interview.time,
    durationMinutes: interview.durationMinutes,
    attendeeEmails: [interview.candidateId?.email, interview.interviewerEmail].filter(Boolean),
  });

  if (!isValidGoogleMeetUrl(result.meetingLink)) {
    throw new ApiError(
      502,
      'Google Calendar did not return a valid Google Meet link. Interview link remains pending.'
    );
  }

  const duplicateOther = await Interview.findOne({
    _id: { $ne: interview._id },
    meetingLink: result.meetingLink,
  }).lean();
  if (duplicateOther) {
    throw new ApiError(
      409,
      'Returned conference link matches another interview. Please retry to generate a unique conference.'
    );
  }

  interview.googleEventId = result.googleEventId;
  interview.conferenceRequestId = result.conferenceRequestId || interview.conferenceRequestId;
  interview.meetingLink = result.meetingLink;
  interview.calendarEventUrl = result.calendarEventUrl || '';
  interview.meetingStatus = 'Meet Link Ready';
  await interview.save();

  await createNotification({
    userId: interview.candidateId._id || interview.candidateId,
    title: 'Google Meet Link Updated',
    message: `A verified Google Meet link is now ready for your ${interview.round} (${interview.jobId?.title || 'Interview'}).`,
    type: 'interview',
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id },
  });

  await logActivity({
    userId: req.user._id,
    userRole: req.user.role,
    action: 'INTERVIEW_MEET_REGENERATED',
    description: `Generated verified Google Meet conference (${interview.googleEventId}) for ${interview.candidateId?.name || 'candidate'}`,
    entityType: 'Interview',
    entityId: interview._id,
  });

  res.json({
    success: true,
    message: 'Verified Google Meet link generated and saved.',
    data: { interview: sanitizeInterviewForResponse(interview) },
  });
});

exports.cancelInterview = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Interview ID');
  const { reason = '' } = req.body;

  const interview = await Interview.findById(req.params.id).populate('jobId', 'title');
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (String(interview.recruiterId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this interview');
  }

  if (interview.googleEventId) {
    await cancelGoogleMeetInterviewEvent({
      userId: interview.recruiterId || req.user._id,
      googleEventId: interview.googleEventId,
    });
  }

  interview.status = 'Cancelled';
  interview.meetingStatus = 'Cancelled';
  if (reason) interview.notes = `${interview.notes ? `${interview.notes}\n` : ''}Cancelled: ${reason}`;
  await interview.save();

  await createNotification({
    userId: interview.candidateId,
    title: 'Interview Cancelled',
    message: `Your ${interview.round} interview for ${interview.jobId.title} has been cancelled.${
      reason ? ` Reason: ${reason}` : ''
    }`,
    type: 'interview',
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id },
  });

  res.json({
    success: true,
    message: 'Interview cancelled',
    data: { interview },
  });
});

exports.downloadInterviewIcs = asyncHandler(async (req, res) => {
  ensureValidObjectId(req.params.id, 'Interview ID');
  const interview = await Interview.findById(req.params.id).populate({
    path: 'jobId',
    select: 'title companyId',
    populate: { path: 'companyId', select: 'name' },
  });

  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  const isParticipant =
    String(interview.candidateId) === String(req.user._id) ||
    String(interview.recruiterId) === String(req.user._id) ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to export this calendar event');
  }

  const ics = buildIcsContent({
    uid: String(interview._id),
    title: `${interview.jobId?.title || 'Interview'} — ${interview.round}`,
    description: `Company: ${interview.jobId?.companyId?.name || ''}\nType: ${
      interview.interviewType
    }\n${interview.notes || ''}`,
    location:
      interview.interviewType === 'In-Person' ? interview.location : interview.meetingLink,
    date: interview.date,
    time: interview.time,
    durationMinutes: interview.durationMinutes,
  });

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="interview-${interview._id}.ics"`);
  res.send(ics);
});
