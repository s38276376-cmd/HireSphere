import { useMemo, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Video,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import GoogleCalendarConnectionCard from '../../components/GoogleCalendarConnectionCard';
import { interviewService } from '../../services/interviewService';
import { feedbackService } from '../../services/feedbackService';
import { calendarService } from '../../services/calendarService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { getMeetingJoinState } from '../../utils/meetingUtils';
import {
  RECOMMENDATIONS,
  STAGE_RUBRICS,
  buildDefaultRatings,
  getStageProgressSummary,
  resolveStageName,
} from '../../config/interviewStages';

export const RecruiterInterviewsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [interviews, setInterviews] = useState([]);
  const [googleStatus, setGoogleStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [regeneratingId, setRegeneratingId] = useState(null);

  // Reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', time: '' });

  // Schedule Next Stage modal
  const [nextStageGroup, setNextStageGroup] = useState(null);
  const [nextStageForm, setNextStageForm] = useState({
    stage: 'Technical Interview',
    date: '',
    time: '11:00',
    durationMinutes: 45,
    interviewType: 'Video',
    location: '',
    notes: '',
  });

  // 100-Mark Stage-Specific Evaluation Modal
  const [evalTarget, setEvalTarget] = useState(null);
  const [existingFeedback, setExistingFeedback] = useState([]);
  const [evalRatings, setEvalRatings] = useState({});
  const [evalMeta, setEvalMeta] = useState({
    comments: '',
    recommendation: 'Hire',
    finalDecision: 'Selected',
  });

  const loadGoogleStatus = useCallback(async () => {
    try {
      const res = await calendarService.getGoogleStatus();
      setGoogleStatus(res.data || null);
    } catch {
      setGoogleStatus(null);
    }
  }, []);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await interviewService.getMyInterviews();
      setInterviews(res.data?.interviews || []);
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterviews();
    loadGoogleStatus();
  }, [loadInterviews, loadGoogleStatus]);

  useEffect(() => {
    const gcState = searchParams.get('google_calendar');
    if (!gcState) return;
    if (gcState === 'connected') {
      setBanner('Google Calendar connected. New Video interviews will automatically generate verified Google Meet links.');
      loadGoogleStatus();
    } else if (gcState === 'missing_scope') {
      setErrorBanner(
        searchParams.get('reason') ||
          'Google Calendar event permission was not granted during sign-in. Please click Reconnect Google Calendar and check the Google Calendar access box.'
      );
      loadGoogleStatus();
    } else if (gcState === 'denied') {
      setErrorBanner('Google Calendar authorization was declined.');
    } else {
      setErrorBanner(searchParams.get('reason') || 'Unable to connect Google Calendar.');
    }
    searchParams.delete('google_calendar');
    searchParams.delete('reason');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams, loadGoogleStatus]);

  // Consolidate into one card per candidate application and sort Completed to the top
  const applicationCards = useMemo(() => {
    const groups = new Map();

    interviews.forEach((iv) => {
      const appId = String(iv.applicationId?._id || iv.applicationId || iv._id);
      if (!groups.has(appId)) {
        groups.set(appId, {
          applicationId: appId,
          candidate: iv.candidateId,
          job: iv.jobId,
          applicationStatus: iv.applicationId?.status || '',
          interviews: [],
        });
      }
      groups.get(appId).interviews.push(iv);
    });

    const cards = Array.from(groups.values()).map((group) => {
      const summary = getStageProgressSummary(group.interviews);
      const feedbackHistory = summary.stageEntries
        .filter((entry) => entry.feedback)
        .map((entry) => ({
          ...entry.feedback,
          stage: entry.stage,
          rubric: STAGE_RUBRICS[entry.stage] || [],
        }));

      return {
        ...group,
        ...summary,
        feedbackHistory,
      };
    });

    // Completed cards first; then pending cards ordered by earliest upcoming date
    cards.sort((a, b) => {
      if (a.overallStatus === 'Completed' && b.overallStatus !== 'Completed') return -1;
      if (a.overallStatus !== 'Completed' && b.overallStatus === 'Completed') return 1;
      const aDate = a.activeInterview?.date ? new Date(a.activeInterview.date).getTime() : 0;
      const bDate = b.activeInterview?.date ? new Date(b.activeInterview.date).getTime() : 0;
      return aDate - bDate;
    });

    return cards;
  }, [interviews]);

  const evalStage = evalTarget
    ? evalTarget.stage || resolveStageName(evalTarget.round)
    : 'Aptitude Evaluation';
  const currentRubric = STAGE_RUBRICS[evalStage] || STAGE_RUBRICS['Aptitude Evaluation'];

  const totalScore = currentRubric.reduce(
    (sum, item) => sum + (Number(evalRatings[item.key]) || 0),
    0
  );

  const openEvaluationModal = async (iv) => {
    const stage = iv.stage || resolveStageName(iv.round);
    setEvalTarget(iv);
    setErrorBanner('');
    setEvalRatings(buildDefaultRatings(stage));
    setEvalMeta({
      comments: '',
      recommendation: 'Hire',
      finalDecision: stage === 'HR Interview' ? 'Selected' : 'Next Round',
    });

    const appId = iv.applicationId?._id || iv.applicationId;
    try {
      const res = await feedbackService.getByApplication(appId);
      setExistingFeedback(res.data?.feedback || []);
    } catch (_err) {
      setExistingFeedback([]);
    }
  };

  const openNextStageModal = (card) => {
    setErrorBanner('');
    setNextStageGroup(card);
    setNextStageForm({
      stage: card.nextUnlockedStage,
      date: '',
      time: '11:00',
      durationMinutes: 45,
      interviewType: 'Video',
      location: '',
      notes: '',
    });
  };

  const handleScheduleNextStage = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      await interviewService.schedule({
        applicationId: nextStageGroup.applicationId,
        ...nextStageForm,
        round: nextStageForm.stage,
      });
      setNextStageGroup(null);
      setBanner(`${nextStageForm.stage} scheduled for ${nextStageGroup.candidate?.name}.`);
      loadInterviews();
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    try {
      await interviewService.reschedule(rescheduleTarget._id, rescheduleForm);
      setRescheduleTarget(null);
      setBanner('Interview rescheduled and candidate notified.');
      loadInterviews();
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
    }
  };

  const handleCancelInterview = async (id) => {
    const reason = window.prompt('Optional cancellation reason:') || '';
    try {
      await interviewService.cancel(id, reason);
      setBanner('Interview cancelled.');
      loadInterviews();
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
    }
  };

  const handleRegenerateMeet = async (interviewId) => {
    setErrorBanner('');
    setBanner('');
    setRegeneratingId(interviewId);
    try {
      const res = await interviewService.regenerateMeet(interviewId);
      setBanner(res.message || 'Verified Google Meet link generated.');
      await loadInterviews();
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
      await loadGoogleStatus();
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    const ratingsPayload = {};
    currentRubric.forEach((criterion) => {
      ratingsPayload[criterion.key] = Number(evalRatings[criterion.key]);
    });

    const payload = {
      interviewId: evalTarget._id,
      ratings: ratingsPayload,
      comments: evalMeta.comments,
      finalDecision: evalStage === 'HR Interview' ? evalMeta.finalDecision : 'Next Round',
    };

    if (evalStage === 'HR Interview') {
      payload.recommendation = evalMeta.recommendation;
    }

    try {
      await feedbackService.submit(payload);
      setEvalTarget(null);
      setBanner(`${evalStage} evaluation submitted.`);
      loadInterviews();
    } catch (err) {
      setErrorBanner(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/recruiter/dashboard' },
          { label: 'Interviews & Evaluations' },
        ]}
        title="Interviews & Evaluations"
        subtitle="Track sequential 3-stage progress per candidate (Aptitude Evaluation → Technical Interview → HR Interview) with consolidated scorecards."
      />

      {googleStatus && (
        <div className="mb-4">
          <GoogleCalendarConnectionCard
            status={googleStatus}
            onStatusChange={loadGoogleStatus}
            returnTo="/recruiter/interviews"
          />
        </div>
      )}

      {banner && <div className="alert alert-success mb-3">{banner}</div>}
      {errorBanner && <div className="alert alert-danger mb-3">{errorBanner}</div>}

      {loading ? (
        <SkeletonDashboard />
      ) : applicationCards.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled yet"
          description="Schedule an Aptitude Evaluation directly from your Candidate Pipeline."
        />
      ) : (
        <div className="row g-3">
          {applicationCards.map((card) => {
            const activeIv = card.activeInterview;
            return (
              <div key={card.applicationId} className="col-lg-6">
                <div className="hs-card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                      <div>
                        <h5 className="mb-1">{card.candidate?.name}</h5>
                        <div className="small hs-text-muted">
                          {card.job?.title}
                        </div>
                      </div>
                      <StatusBadge status={card.overallStatus} />
                    </div>

                    {/* Sequential 3-Stage Stepper */}
                    <div className="hs-card-soft mb-3">
                      <div className="small fw-bold mb-2">Sequential Stage Progress</div>
                      <div className="d-flex flex-column gap-2">
                        {card.stageEntries.map((entry, idx) => (
                          <div
                            key={entry.stage}
                            className="d-flex justify-content-between align-items-center small bg-white rounded-2 border px-2 py-2"
                          >
                            <div className="d-flex align-items-center gap-2">
                              {entry.completed ? (
                                <CheckCircle2 size={15} className="text-success" />
                              ) : (
                                <span
                                  className="d-inline-flex align-items-center justify-content-center rounded-circle border fw-bold"
                                  style={{ width: '18px', height: '18px', fontSize: '11px' }}
                                >
                                  {idx + 1}
                                </span>
                              )}
                              <span className="fw-semibold">{entry.stage}</span>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              {entry.feedback ? (
                                <>
                                  <span className="hs-tag">
                                    {entry.feedback.totalScore}/100
                                  </span>
                                  {entry.stage === 'HR Interview' &&
                                    entry.feedback.recommendation && (
                                      <span className="hs-tag bg-success-subtle text-success">
                                        {entry.feedback.recommendation}
                                      </span>
                                    )}
                                </>
                              ) : entry.active ? (
                                <span className="hs-text-accent fw-semibold">
                                  {formatDate(entry.interview.date)} · {entry.interview.time}
                                </span>
                              ) : (
                                <span className="hs-text-muted">
                                  {card.nextUnlockedStage === entry.stage ? 'Ready' : 'Locked'}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Active Scheduled Stage Details */}
                    {activeIv && (() => {
                      const meetState = getMeetingJoinState(activeIv);
                      return (
                        <div className="hs-card-soft mb-3 small">
                          <div className="fw-bold mb-1">
                            Active Stage: {activeIv.stage || resolveStageName(activeIv.round)}
                          </div>
                          <div>
                            <strong>When:</strong> {formatDate(activeIv.date)} at {activeIv.time} (
                            {activeIv.durationMinutes} mins)
                          </div>
                          <div>
                            <strong>Type:</strong> {activeIv.interviewType}{' '}
                            <StatusBadge status={meetState.badgeStatus} />
                          </div>
                          {meetState.isOnline && (
                            <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
                              {meetState.canJoin ? (
                                <a
                                  href={meetState.validUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hs-btn-primary hs-btn-sm"
                                >
                                  <Video size={13} /> Join Interview <ExternalLink size={11} />
                                </a>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled
                                    className="hs-btn-outline hs-btn-sm"
                                  >
                                    <Video size={13} /> Join Unavailable
                                  </button>
                                  <button
                                    type="button"
                                    className="hs-btn-primary hs-btn-sm"
                                    disabled={regeneratingId === activeIv._id}
                                    onClick={() => handleRegenerateMeet(activeIv._id)}
                                  >
                                    {regeneratingId === activeIv._id
                                      ? 'Generating Meet...'
                                      : 'Generate Google Meet Link'}
                                  </button>
                                </>
                              )}
                              {!meetState.canJoin && meetState.statusText && (
                                <div className="w-100 hs-text-muted">{meetState.statusText}</div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Cross-Stage Feedback History */}
                    {card.feedbackHistory.length > 0 && (
                      <div className="mb-3">
                        <div className="small fw-bold mb-2">Feedback History</div>
                        <div className="d-flex flex-column gap-2">
                          {card.feedbackHistory.map((fb) => (
                            <div key={fb._id} className="p-2 rounded-2 border bg-light small">
                              <div className="d-flex justify-content-between align-items-center fw-semibold">
                                <span>{fb.stage}</span>
                                <span className="hs-text-accent">
                                  {fb.totalScore}/100
                                  {fb.stage === 'HR Interview' && fb.recommendation
                                    ? ` · ${fb.recommendation}`
                                    : ''}
                                </span>
                              </div>
                              {fb.comments && (
                                <div className="hs-text-muted mt-1">{fb.comments}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="d-flex flex-wrap gap-2 pt-2 border-top">
                    {activeIv && (
                      <>
                        <button
                          type="button"
                          className="hs-btn-primary hs-btn-sm"
                          onClick={() => openEvaluationModal(activeIv)}
                        >
                          <ClipboardCheck size={14} /> Evaluate{' '}
                          {activeIv.stage || resolveStageName(activeIv.round)}
                        </button>
                        <button
                          type="button"
                          className="hs-btn-outline hs-btn-sm"
                          onClick={() => {
                            setRescheduleTarget(activeIv);
                            setRescheduleForm({
                              date: new Date(activeIv.date).toISOString().split('T')[0],
                              time: activeIv.time,
                            });
                          }}
                        >
                          <Clock size={14} /> Reschedule
                        </button>
                        <button
                          type="button"
                          className="hs-btn-outline-danger"
                          onClick={() => handleCancelInterview(activeIv._id)}
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      </>
                    )}

                    {!activeIv && card.nextUnlockedStage && (
                      <button
                        type="button"
                        className="hs-btn-primary hs-btn-sm"
                        onClick={() => openNextStageModal(card)}
                      >
                        <CalendarPlus size={14} /> Schedule {card.nextUnlockedStage}
                      </button>
                    )}

                    {card.allCompleted && (
                      <span className="small text-success fw-semibold d-inline-flex align-items-center gap-1">
                        <CheckCircle2 size={14} /> All 3 interview stages evaluated
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Next Sequential Stage Modal */}
      {nextStageGroup && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog" style={{ maxWidth: '520px' }}>
            <h4 className="mb-1">Schedule {nextStageForm.stage}</h4>
            <p className="small hs-text-muted mb-3">
              {nextStageGroup.candidate?.name} • {nextStageGroup.job?.title}
            </p>
            <form onSubmit={handleScheduleNextStage}>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={nextStageForm.date}
                    onChange={(e) => setNextStageForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Time</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={nextStageForm.time}
                    onChange={(e) => setNextStageForm((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Interview Type</label>
                  <select
                    className="form-select"
                    value={nextStageForm.interviewType}
                    onChange={(e) =>
                      setNextStageForm((p) => ({ ...p, interviewType: e.target.value }))
                    }
                  >
                    <option value="Video">Video</option>
                    <option value="Phone">Phone</option>
                    <option value="In-Person">In-Person</option>
                    <option value="Technical Panel">Technical Panel</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Duration (mins)</label>
                  <input
                    type="number"
                    min="15"
                    className="form-control"
                    value={nextStageForm.durationMinutes}
                    onChange={(e) =>
                      setNextStageForm((p) => ({ ...p, durationMinutes: e.target.value }))
                    }
                  />
                </div>
                {nextStageForm.interviewType === 'In-Person' ? (
                  <div className="col-12">
                    <label className="form-label">Location</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={nextStageForm.location}
                      onChange={(e) =>
                        setNextStageForm((p) => ({ ...p, location: e.target.value }))
                      }
                    />
                  </div>
                ) : nextStageForm.interviewType === 'Phone' ? (
                  <div className="col-12">
                    <div className="hs-card-soft small hs-text-muted">
                      Phone interview selected — scheduled without a Google Meet room link.
                    </div>
                  </div>
                ) : (
                  <div className="col-12">
                    <GoogleCalendarConnectionCard
                      status={googleStatus}
                      onStatusChange={loadGoogleStatus}
                      returnTo="/recruiter/interviews"
                      compact
                    />
                  </div>
                )}
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setNextStageGroup(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hs-btn-primary"
                  disabled={
                    (nextStageForm.interviewType === 'Video' ||
                      nextStageForm.interviewType === 'Technical Panel') &&
                    !googleStatus?.connected
                  }
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog" style={{ maxWidth: '480px' }}>
            <h4 className="mb-3">Reschedule Interview</h4>
            <form onSubmit={handleRescheduleSubmit}>
              <div className="mb-3">
                <label className="form-label">New Date</label>
                <input
                  type="date"
                  className="form-control"
                  required
                  value={rescheduleForm.date}
                  onChange={(e) => setRescheduleForm((p) => ({ ...p, date: e.target.value }))}
                />
              </div>
              <div className="mb-4">
                <label className="form-label">New Time</label>
                <input
                  type="time"
                  className="form-control"
                  required
                  value={rescheduleForm.time}
                  onChange={(e) => setRescheduleForm((p) => ({ ...p, time: e.target.value }))}
                />
                {(rescheduleTarget.interviewType === 'Video' ||
                  rescheduleTarget.interviewType === 'Technical Panel') && (
                  <div className="form-text mt-1">
                    Rescheduling updates the connected Google Calendar event and retains the verified Google Meet conference link.
                  </div>
                )}
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setRescheduleTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="hs-btn-primary">
                  Save Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stage-Specific 100-Point Evaluation Modal */}
      {evalTarget && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog hs-modal-dialog-lg">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <h4 className="mb-1">{evalStage} Evaluation</h4>
                <div className="small hs-text-muted">
                  {evalTarget.candidateId?.name} • {evalTarget.jobId?.title}
                </div>
              </div>
              <span className="hs-status-badge hs-status-review fs-6">
                Total Score: {totalScore} / 100
              </span>
            </div>

            {existingFeedback.length > 0 && (
              <div className="hs-card-soft mb-3" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                <div className="fw-bold small mb-2">Previous Stage Feedback History</div>
                {existingFeedback.map((fb) => {
                  const fbStage = fb.stage || resolveStageName(fb.interviewId?.round);
                  const fbRubric = STAGE_RUBRICS[fbStage] || [];
                  return (
                    <div key={fb._id} className="p-2 bg-white rounded-2 border small mb-2">
                      <div className="d-flex justify-content-between fw-bold">
                        <span>
                          {fbStage} — {fb.evaluatorName || 'Evaluator'}
                          {fbStage === 'HR Interview' && fb.recommendation
                            ? ` (${fb.recommendation})`
                            : ''}
                        </span>
                        <span className="hs-text-accent">{fb.totalScore}/100</span>
                      </div>
                      {fb.ratings && (
                        <div className="d-flex flex-wrap gap-2 mt-2">
                          {fbRubric.map((criterion) => (
                            <span key={criterion.key} className="hs-tag">
                              {criterion.label}: {fb.ratings[criterion.key] ?? 0}/{criterion.max}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-2">{fb.comments}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="hs-card-soft mb-3">
              <div className="d-flex justify-content-between align-items-center small fw-semibold mb-2">
                <span>{evalStage} 100-Point Rubric Preview</span>
                <span>{totalScore} / 100</span>
              </div>
              <div className="hs-progress-track">
                <div
                  className="hs-progress-fill"
                  style={{ width: `${Math.min(100, Math.max(0, totalScore))}%` }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmitEvaluation}>
              <div className="row g-3 mb-3">
                {currentRubric.map((criterion) => (
                  <div key={criterion.key} className="col-md-6">
                    <label className="form-label">
                      {criterion.label} (0–{criterion.max})
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={criterion.max}
                      required
                      className="form-control"
                      value={evalRatings[criterion.key] ?? 0}
                      onChange={(e) =>
                        setEvalRatings((prev) => ({
                          ...prev,
                          [criterion.key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}

                {evalStage === 'HR Interview' && (
                  <>
                    <div className="col-md-6">
                      <label className="form-label">Hiring Recommendation</label>
                      <select
                        className="form-select"
                        required
                        value={evalMeta.recommendation}
                        onChange={(e) =>
                          setEvalMeta((p) => ({ ...p, recommendation: e.target.value }))
                        }
                      >
                        {RECOMMENDATIONS.map((rec) => (
                          <option key={rec} value={rec}>
                            {rec}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Final Decision</label>
                      <select
                        className="form-select"
                        value={evalMeta.finalDecision}
                        onChange={(e) =>
                          setEvalMeta((p) => ({ ...p, finalDecision: e.target.value }))
                        }
                      >
                        <option value="Selected">Select Candidate</option>
                        <option value="Rejected">Reject Candidate</option>
                        <option value="Pending">Keep Pending</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="col-12">
                  <label className="form-label">Evaluator Notes &amp; Detailed Feedback</label>
                  <textarea
                    rows={3}
                    required
                    className="form-control"
                    placeholder={`Share structured observations from the ${evalStage}...`}
                    value={evalMeta.comments}
                    onChange={(e) => setEvalMeta((p) => ({ ...p, comments: e.target.value }))}
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setEvalTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="hs-btn-primary">
                  Submit {evalStage} Scorecard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default RecruiterInterviewsPage;
