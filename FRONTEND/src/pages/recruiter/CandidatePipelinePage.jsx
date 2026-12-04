import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  CalendarPlus,
  Columns3,
  Download,
  Eye,
  FileText,
  ListFilter,
  MessageSquarePlus,
  Sparkles,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import DashboardToolbar from '../../components/DashboardToolbar';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import GoogleCalendarConnectionCard from '../../components/GoogleCalendarConnectionCard';
import { applicationService } from '../../services/applicationService';
import { interviewService } from '../../services/interviewService';
import { jobService } from '../../services/jobService';
import { calendarService } from '../../services/calendarService';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';
import { formatDate, getCompanyColor } from '../../utils/formatters';
import {
  ALL_APPLICATION_STAGES,
  RECRUITER_SETTABLE_STATUSES,
} from '../../config/applicationStages';
import {
  INTERVIEW_STAGES,
  getStageProgressSummary,
} from '../../config/interviewStages';

const STATUS_OPTIONS = RECRUITER_SETTABLE_STATUSES;
const FILTER_STATUS_OPTIONS = ALL_APPLICATION_STAGES;

const KANBAN_COLUMNS = [
  { status: 'Applied', label: 'Applied', cls: 'hs-kanban-col-applied' },
  { status: 'Under Review', label: 'Under Review', cls: 'hs-kanban-col-review' },
  { status: 'Shortlisted', label: 'Shortlisted', cls: 'hs-kanban-col-shortlisted' },
  { status: 'Aptitude Round', label: 'Aptitude Round', cls: 'hs-kanban-col-aptitude' },
  { status: 'Technical Round', label: 'Technical Round', cls: 'hs-kanban-col-technical' },
  { status: 'Interview Scheduled', label: 'Interview', cls: 'hs-kanban-col-interview' },
  { status: 'Selected', label: 'Selected', cls: 'hs-kanban-col-selected' },
];

export const CandidatePipelinePage = () => {
  const { jobId: routeJobId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [googleStatus, setGoogleStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('board');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const [filters, setFilters] = useState({
    jobId: routeJobId || '',
    status: '',
    skill: '',
    minExperience: '',
  });

  // Candidate detail / notes modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [statusFeedback, setStatusFeedback] = useState('');

  // Schedule interview modal
  const [scheduleApp, setScheduleApp] = useState(null);
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleProgress, setScheduleProgress] = useState(null);
  const [loadingStages, setLoadingStages] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    stage: 'Aptitude Evaluation',
    date: '',
    time: '11:00',
    durationMinutes: 45,
    interviewType: 'Video',
    location: '',
    notes: '',
  });

  // Offer modal
  const [offerApp, setOfferApp] = useState(null);
  const [offerForm, setOfferForm] = useState({
    salary: '',
    joiningDate: '',
    employmentType: 'Full-time',
    notes: '',
  });

  const refreshGoogleStatus = useCallback(async () => {
    try {
      const res = await calendarService.getGoogleStatus();
      setGoogleStatus(res.data || null);
    } catch {
      setGoogleStatus(null);
    }
  }, []);

  const loadPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appRes] = await Promise.all([
        jobService.getRecruiterJobs(),
        applicationService.getPipelineApplications({
          ...(filters.jobId ? { jobId: filters.jobId } : {}),
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.skill ? { skill: filters.skill } : {}),
          ...(filters.minExperience !== '' ? { minExperience: filters.minExperience } : {}),
        }),
      ]);
      setJobs(jobsRes.data?.jobs || []);
      setApplications(appRes.data?.applications || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPipeline();
    refreshGoogleStatus();
  }, [loadPipeline, refreshGoogleStatus]);

  useEffect(() => {
    const gcState = searchParams.get('google_calendar');
    if (!gcState) return;
    if (gcState === 'connected') {
      setFeedbackBanner('Google Calendar connected. Video interviews will now generate verified Google Meet links.');
      refreshGoogleStatus();
    } else if (gcState === 'missing_scope') {
      setScheduleError(
        searchParams.get('reason') ||
          'Google Calendar event permission was not granted during sign-in. Please reconnect and allow Calendar access.'
      );
      refreshGoogleStatus();
    }
    searchParams.delete('google_calendar');
    searchParams.delete('reason');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams, refreshGoogleStatus]);

  const stageCounts = useMemo(() => {
    const counts = {
      total: applications.length,
      Applied: 0,
      'Under Review': 0,
      Shortlisted: 0,
      'Aptitude Round': 0,
      'Technical Round': 0,
      'Interview Scheduled': 0,
      Selected: 0,
      Rejected: 0,
      Withdrawn: 0,
    };
    applications.forEach((a) => {
      if (counts[a.status] !== undefined) counts[a.status] += 1;
    });
    return counts;
  }, [applications]);

  const handleStatusChange = async (appId, newStatus) => {
    await applicationService.updateStatus(appId, {
      status: newStatus,
      feedback: statusFeedback,
    });
    setStatusFeedback('');
    setFeedbackBanner(`Candidate moved to "${newStatus}".`);
    loadPipeline();
    if (selectedApp && selectedApp._id === appId) {
      const refreshed = await applicationService.getApplicationById(appId);
      setSelectedApp({
        ...refreshed.data.application,
        candidateProfile: refreshed.data.candidateProfile,
      });
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !selectedApp) return;
    const res = await applicationService.addNote(selectedApp._id, noteText);
    setSelectedApp((prev) => ({ ...prev, recruiterNotes: res.data.recruiterNotes }));
    setNoteText('');
  };

  const openApplicationDetails = async (app) => {
    const res = await applicationService.getApplicationById(app._id);
    setSelectedApp({
      ...res.data.application,
      candidateProfile: res.data.candidateProfile,
    });
  };

  const openScheduleModal = async (app) => {
    setScheduleApp(app);
    setScheduleError('');
    setScheduleProgress(null);
    setLoadingStages(true);
    try {
      const res = await interviewService.getApplicationInterviews(app._id);
      const summary = getStageProgressSummary(res.data?.interviews || []);
      setScheduleProgress(summary);
      setInterviewForm((prev) => ({
        ...prev,
        stage: summary.nextUnlockedStage || INTERVIEW_STAGES[0],
        notes: '',
      }));
    } catch (err) {
      setScheduleError(getErrorMessage(err));
    } finally {
      setLoadingStages(false);
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setScheduleError('');
    if (scheduleProgress && !scheduleProgress.nextUnlockedStage) {
      setScheduleError(
        scheduleProgress.allCompleted
          ? 'All 3 sequential interview stages are already completed for this candidate.'
          : `Complete "${scheduleProgress.activeInterview?.stage || 'current stage'}" and submit its scorecard before scheduling the next stage.`
      );
      return;
    }

    try {
      await interviewService.schedule({
        applicationId: scheduleApp._id,
        ...interviewForm,
        round: interviewForm.stage,
      });
      setScheduleApp(null);
      setFeedbackBanner(`${interviewForm.stage} scheduled and candidate notified.`);
      loadPipeline();
    } catch (err) {
      setScheduleError(getErrorMessage(err));
    }
  };

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    try {
      await applicationService.issueOffer(offerApp._id, offerForm);
      setOfferApp(null);
      setFeedbackBanner('Offer issued and candidate marked Selected.');
      loadPipeline();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleDownloadOffer = async (appId) => {
    const blob = await applicationService.downloadOfferLetterBlob(appId);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Offer_Letter_${appId}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/recruiter/dashboard' },
          { label: 'Candidate Pipeline' },
        ]}
        title="Candidate Pipeline"
        subtitle="Review applicants across every hiring stage, add private notes, and schedule interviews."
        actions={
          <>
            <button
              type="button"
              className={viewMode === 'board' ? 'hs-btn-primary hs-btn-sm' : 'hs-btn-outline hs-btn-sm'}
              onClick={() => setViewMode('board')}
            >
              <Columns3 size={15} /> Board View
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'hs-btn-primary hs-btn-sm' : 'hs-btn-outline hs-btn-sm'}
              onClick={() => setViewMode('table')}
            >
              <ListFilter size={15} /> Table View
            </button>
          </>
        }
      />

      {/* 5-Stage Summary Strip matching Reference ATS Board */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100 d-flex flex-column justify-content-between">
            <div className="hs-stat-value">{stageCounts.total}</div>
            <div className="hs-stat-label">Total Applications</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100 d-flex flex-column justify-content-between">
            <div className="hs-stat-value">{stageCounts['Under Review']}</div>
            <div className="hs-stat-label">Under Review</div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100 d-flex flex-column justify-content-between">
            <div className="hs-stat-value">{stageCounts.Shortlisted}</div>
            <div className="hs-stat-label">Shortlisted</div>
          </div>
        </div>
        <div className="col-6 col-md-6 col-xl">
          <div className="hs-stat-card h-100 d-flex flex-column justify-content-between">
            <div className="hs-stat-value">{stageCounts['Interview Scheduled']}</div>
            <div className="hs-stat-label">Interview Scheduled</div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl">
          <div className="hs-stat-card h-100 d-flex flex-column justify-content-between">
            <div className="hs-stat-value">{stageCounts.Selected}</div>
            <div className="hs-stat-label">Selected</div>
          </div>
        </div>
      </div>

      {feedbackBanner && (
        <div className="alert alert-success alert-dismissible fade show mb-3">
          {feedbackBanner}
          <button
            type="button"
            className="btn-close"
            onClick={() => setFeedbackBanner('')}
          />
        </div>
      )}

      {/* Filter Bar */}
      <DashboardToolbar>
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label">Filter by Job</label>
            <select
              className="form-select"
              value={filters.jobId}
              onChange={(e) => setFilters((p) => ({ ...p, jobId: e.target.value }))}
            >
              <option value="">All Jobs</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Application Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All Stages</option>
              {FILTER_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Candidate Skill</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. React, MongoDB"
              value={filters.skill}
              onChange={(e) => setFilters((p) => ({ ...p, skill: e.target.value }))}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Min Experience (Yrs)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="0"
              value={filters.minExperience}
              onChange={(e) => setFilters((p) => ({ ...p, minExperience: e.target.value }))}
            />
          </div>
        </div>
      </DashboardToolbar>

      {loading ? (
        <SkeletonDashboard />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No candidates match your filters"
          description="Try resetting your pipeline filters or wait for new applications."
        />
      ) : viewMode === 'board' ? (
        <>
          <div className="hs-kanban-board-wrap mb-4">
            <div className="hs-kanban-board">
              {KANBAN_COLUMNS.map((col) => {
              const colApps = applications.filter((a) => a.status === col.status);
              return (
                <div key={col.status} className={`hs-kanban-col ${col.cls}`}>
                  <div className="hs-kanban-col-header">
                    <span>
                      {col.label} ({colApps.length})
                    </span>
                  </div>

                  <div className="d-flex flex-column gap-2">
                    {colApps.length === 0 ? (
                      <div className="small hs-text-muted text-center py-3">
                        No candidates
                      </div>
                    ) : (
                      colApps.map((app) => {
                        const cand = app.candidateId || {};
                        const prof = app.candidateProfile || {};
                        const isWithdrawn = app.status === 'Withdrawn';
                        return (
                          <div key={app._id} className="hs-kanban-card">
                            <div className="d-flex align-items-center gap-2 mb-2">
                              <div
                                className="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  fontSize: '13px',
                                  backgroundColor: getCompanyColor(cand.name),
                                }}
                              >
                                {cand.name?.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="fw-bold small text-truncate">{cand.name}</div>
                                <div
                                  className="hs-text-muted text-truncate"
                                  style={{ fontSize: '12px' }}
                                >
                                  {app.jobId?.title}
                                </div>
                              </div>
                            </div>

                            <div className="d-flex justify-content-between align-items-center small mb-2">
                              <span className="hs-text-muted">
                                {prof.totalExperienceYears || 0} yrs exp
                              </span>
                              <span className="hs-status-badge hs-status-review">
                                <Sparkles size={11} /> {app.matchScore || 0}%
                              </span>
                            </div>

                            <select
                              className="form-select form-select-sm mb-2"
                              value={app.status}
                              disabled={isWithdrawn}
                              onChange={(e) => handleStatusChange(app._id, e.target.value)}
                            >
                              {STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            <div className="d-flex gap-1">
                              <button
                                type="button"
                                className="hs-btn-outline hs-btn-sm flex-grow-1 px-2"
                                title="Inspect Profile & Notes"
                                aria-label={`Inspect ${cand.name}`}
                                onClick={() => openApplicationDetails(app)}
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                type="button"
                                className="hs-btn-outline hs-btn-sm flex-grow-1 px-2"
                                title="Schedule Interview"
                                aria-label={`Schedule interview for ${cand.name}`}
                                disabled={isWithdrawn}
                                onClick={() => openScheduleModal(app)}
                              >
                                <CalendarPlus size={13} />
                              </button>
                              <button
                                type="button"
                                className="hs-btn-outline-success flex-grow-1 px-2"
                                title="Issue Offer"
                                aria-label={`Issue offer for ${cand.name}`}
                                disabled={isWithdrawn}
                                onClick={() => {
                                  setOfferApp(app);
                                  setOfferForm({
                                    salary: app.jobId?.salaryDisplay || '',
                                    joiningDate: '',
                                    employmentType: app.jobId?.jobType || 'Full-time',
                                    notes: '',
                                  });
                                }}
                              >
                                <Award size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          </div>

          {(stageCounts.Rejected > 0 || stageCounts.Withdrawn > 0) && (
            <div className="hs-card-soft small d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>
                Terminal outcomes: <strong>{stageCounts.Rejected}</strong> rejected •{' '}
                <strong>{stageCounts.Withdrawn}</strong> withdrawn by candidate.
              </span>
              <button
                type="button"
                className="hs-btn-outline hs-btn-sm"
                onClick={() => setViewMode('table')}
              >
                Inspect All Outcomes in Table
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Applied Role</th>
                  <th>Skill Match</th>
                  <th>Status</th>
                  <th>Quick Stage</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const cand = app.candidateId || {};
                  const prof = app.candidateProfile || {};
                  return (
                    <tr key={app._id}>
                      <td>
                        <div className="fw-bold">{cand.name}</div>
                        <div className="small hs-text-muted">
                          {prof.headline || cand.email} • {prof.totalExperienceYears || 0} yrs
                        </div>
                      </td>
                      <td>
                        <div className="fw-semibold">{app.jobId?.title}</div>
                        <div className="small hs-text-muted">{formatDate(app.appliedAt)}</div>
                      </td>
                      <td>
                        <span className="hs-status-badge hs-status-review">
                          <Sparkles size={13} /> {app.matchScore || 0}%
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td>
                        {app.status === 'Withdrawn' ? (
                          <span className="small hs-text-muted">Withdrawn by candidate</span>
                        ) : (
                          <select
                            className="form-select form-select-sm"
                            style={{ minWidth: '176px' }}
                            value={app.status}
                            onChange={(e) => handleStatusChange(app._id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td>
                        <div className="hs-table-actions">
                          <button
                            type="button"
                            className="hs-btn-outline hs-btn-sm"
                            title="Inspect Profile & Notes"
                            aria-label={`Inspect ${cand.name}`}
                            onClick={() => openApplicationDetails(app)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="hs-btn-outline hs-btn-sm"
                            title="Schedule Interview"
                            aria-label={`Schedule interview for ${cand.name}`}
                            onClick={() => openScheduleModal(app)}
                          >
                            <CalendarPlus size={14} />
                          </button>
                          <button
                            type="button"
                            className="hs-btn-outline-success"
                            title="Issue Offer"
                            aria-label={`Issue offer for ${cand.name}`}
                            onClick={() => {
                              setOfferApp(app);
                              setOfferForm({
                                salary: app.jobId?.salaryDisplay || '',
                                joiningDate: '',
                                employmentType: app.jobId?.jobType || 'Full-time',
                                notes: '',
                              });
                            }}
                          >
                            <Award size={14} />
                          </button>
                          {app.status === 'Selected' && (
                            <button
                              type="button"
                              className="hs-btn-success"
                              title="Download Offer PDF"
                              aria-label={`Download offer letter for ${cand.name}`}
                              onClick={() => handleDownloadOffer(app._id)}
                            >
                              <Download size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Candidate Profile & Internal Notes Modal */}
      {selectedApp && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog hs-modal-dialog-lg">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <h4 className="mb-1">{selectedApp.candidateId?.name}</h4>
                <div className="small hs-text-muted">
                  {selectedApp.candidateId?.email} • Applied for{' '}
                  <strong>{selectedApp.jobId?.title}</strong>
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setSelectedApp(null)}
              />
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-7">
                <div className="hs-card-soft mb-3">
                  <div className="fw-bold small mb-1">Candidate Summary</div>
                  <div className="small mb-2">
                    {selectedApp.candidateProfile?.headline || 'No headline provided'} (
                    {selectedApp.candidateProfile?.totalExperienceYears || 0} yrs exp)
                  </div>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    {(selectedApp.candidateProfile?.skills || []).map((sk) => (
                      <span key={sk} className="hs-skill-chip">
                        {sk}
                      </span>
                    ))}
                  </div>
                  <a
                    href={resolveAssetUrl(selectedApp.resume?.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hs-btn-primary hs-btn-sm mt-2"
                  >
                    <FileText size={14} /> View Uploaded Resume PDF
                  </a>
                </div>

                {selectedApp.coverLetter && (
                  <div className="hs-card-soft mb-3 small">
                    <div className="fw-bold mb-1">Cover Letter</div>
                    <div>{selectedApp.coverLetter}</div>
                  </div>
                )}

                {selectedApp.candidateProfile?.experience?.length > 0 && (
                  <div className="hs-card-soft mb-3 small">
                    <div className="fw-bold mb-2">Work Experience</div>
                    {selectedApp.candidateProfile.experience.map((ex, i) => (
                      <div key={i} className="mb-2">
                        <div className="fw-semibold">
                          {ex.title} — {ex.company}
                        </div>
                        <div className="hs-text-muted">
                          {ex.startDate} – {ex.endDate}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedApp.candidateProfile?.education?.length > 0 && (
                  <div className="hs-card-soft small">
                    <div className="fw-bold mb-2">Education</div>
                    {selectedApp.candidateProfile.education.map((ed, i) => (
                      <div key={i}>
                        <strong>{ed.degree}</strong> — {ed.institution} ({ed.endYear})
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="col-md-5">
                <div className="hs-card-soft mb-3">
                  <div className="fw-bold small mb-2">Update Status &amp; Candidate Feedback</div>
                  <textarea
                    rows={2}
                    className="form-control form-control-sm mb-2"
                    placeholder="Optional feedback visible to candidate..."
                    value={statusFeedback}
                    onChange={(e) => setStatusFeedback(e.target.value)}
                  />
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="hs-btn-primary hs-btn-sm"
                      onClick={() => handleStatusChange(selectedApp._id, 'Shortlisted')}
                    >
                      Shortlist
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleStatusChange(selectedApp._id, 'Rejected')}
                    >
                      Reject
                    </button>
                  </div>
                </div>

                <div className="hs-card-soft">
                  <div className="fw-bold small mb-2">Private Recruiter Notes</div>
                  <div className="d-flex flex-column gap-2 mb-3">
                    {(selectedApp.recruiterNotes || []).length === 0 ? (
                      <div className="small hs-text-muted">No internal notes yet.</div>
                    ) : (
                      selectedApp.recruiterNotes.map((n) => (
                        <div key={n._id} className="p-2 bg-white rounded-2 border small">
                          <div>{n.note}</div>
                          <div className="text-muted" style={{ fontSize: '11px' }}>
                            {n.authorId?.name} • {formatDate(n.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleAddNote} className="d-flex gap-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Add private note..."
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                    />
                    <button type="submit" className="hs-btn-secondary hs-btn-sm">
                      <MessageSquarePlus size={14} />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {scheduleApp && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog">
            <h4 className="mb-1">Schedule Sequential Interview</h4>
            <p className="small hs-text-muted mb-3">
              {scheduleApp.candidateId?.name} • {scheduleApp.jobId?.title}
            </p>

            {scheduleError && <div className="alert alert-danger py-2 small">{scheduleError}</div>}

            {scheduleProgress && (
              <div className="hs-card-soft mb-3 small">
                <div className="fw-bold mb-2">Sequential Stage Progress</div>
                <div className="d-flex flex-wrap gap-2">
                  {scheduleProgress.stageEntries.map((entry, idx) => (
                    <span
                      key={entry.stage}
                      className={`hs-tag ${
                        entry.completed
                          ? 'bg-success-subtle text-success'
                          : entry.active
                          ? 'bg-warning-subtle text-warning-emphasis'
                          : ''
                      }`}
                    >
                      {idx + 1}. {entry.stage}
                      {entry.completed
                        ? ' (Completed)'
                        : entry.active
                        ? ' (Scheduled)'
                        : scheduleProgress.nextUnlockedStage === entry.stage
                        ? ' (Next)'
                        : ' (Locked)'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleScheduleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label">Interview Stage</label>
                  <select
                    className="form-select"
                    disabled={loadingStages || !scheduleProgress?.nextUnlockedStage}
                    value={interviewForm.stage}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, stage: e.target.value }))
                    }
                  >
                    {INTERVIEW_STAGES.map((stageName) => {
                      const canSelect = scheduleProgress?.nextUnlockedStage === stageName;
                      return (
                        <option key={stageName} value={stageName} disabled={!canSelect}>
                          {stageName}
                          {!canSelect ? ' (Unavailable)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Interview Type</label>
                  <select
                    className="form-select"
                    value={interviewForm.interviewType}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, interviewType: e.target.value }))
                    }
                  >
                    <option value="Video">Video</option>
                    <option value="Phone">Phone</option>
                    <option value="In-Person">In-Person</option>
                    <option value="Technical Panel">Technical Panel</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={interviewForm.date}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Time</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={interviewForm.time}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, time: e.target.value }))}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Duration (mins)</label>
                  <input
                    type="number"
                    min="15"
                    className="form-control"
                    value={interviewForm.durationMinutes}
                    onChange={(e) =>
                      setInterviewForm((p) => ({ ...p, durationMinutes: e.target.value }))
                    }
                  />
                </div>
                {interviewForm.interviewType === 'In-Person' ? (
                  <div className="col-12">
                    <label className="form-label">Physical Location</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={interviewForm.location}
                      onChange={(e) =>
                        setInterviewForm((p) => ({ ...p, location: e.target.value }))
                      }
                    />
                  </div>
                ) : interviewForm.interviewType === 'Phone' ? (
                  <div className="col-12">
                    <div className="hs-card-soft small hs-text-muted">
                      Phone interview selected — calendar invitation will be generated without a video room link.
                    </div>
                  </div>
                ) : (
                  <div className="col-12">
                    <GoogleCalendarConnectionCard
                      status={googleStatus}
                      onStatusChange={refreshGoogleStatus}
                      returnTo="/recruiter/pipeline"
                      compact
                    />
                  </div>
                )}
                <div className="col-12">
                  <label className="form-label">Interview Notes</label>
                  <textarea
                    rows={2}
                    className="form-control"
                    value={interviewForm.notes}
                    onChange={(e) => setInterviewForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setScheduleApp(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="hs-btn-primary"
                  disabled={
                    loadingStages ||
                    (scheduleProgress && !scheduleProgress.nextUnlockedStage) ||
                    ((interviewForm.interviewType === 'Video' ||
                      interviewForm.interviewType === 'Technical Panel') &&
                      !googleStatus?.connected)
                  }
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Offer Modal */}
      {offerApp && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog" style={{ maxWidth: '520px' }}>
            <h4 className="mb-1">Issue Official Offer</h4>
            <p className="small hs-text-muted mb-3">
              {offerApp.candidateId?.name} • {offerApp.jobId?.title}
            </p>
            <form onSubmit={handleOfferSubmit}>
              <div className="mb-3">
                <label className="form-label">Offered Compensation</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. ₹16,00,000 per annum"
                  value={offerForm.salary}
                  onChange={(e) => setOfferForm((p) => ({ ...p, salary: e.target.value }))}
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Proposed Joining Date</label>
                <input
                  type="date"
                  className="form-control"
                  required
                  value={offerForm.joiningDate}
                  onChange={(e) =>
                    setOfferForm((p) => ({ ...p, joiningDate: e.target.value }))
                  }
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Offer Terms / Notes</label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={offerForm.notes}
                  onChange={(e) => setOfferForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setOfferApp(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="hs-btn-primary">
                  Issue Offer &amp; Mark Selected
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default CandidatePipelinePage;
