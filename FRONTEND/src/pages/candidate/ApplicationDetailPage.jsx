import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Download,
  ExternalLink,
  FileText,
  IndianRupee,
  Info,
  MapPin,
  Video,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { applicationService } from '../../services/applicationService';
import { interviewService } from '../../services/interviewService';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';
import {
  ACTIVE_APPLICATION_STAGES,
  canWithdrawApplication,
} from '../../config/applicationStages';
import { formatDate, formatShortDate } from '../../utils/formatters';
import { getMeetingJoinState } from '../../utils/meetingUtils';

export const ApplicationDetailPage = () => {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingOffer, setDownloadingOffer] = useState(false);

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [appRes, intRes] = await Promise.all([
          applicationService.getApplicationById(id),
          interviewService.getApplicationInterviews(id),
        ]);
        setApplication(appRes.data.application);
        setInterviews(intRes.data.interviews || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDownloadOfferLetter = async () => {
    setDownloadingOffer(true);
    try {
      const blob = await applicationService.downloadOfferLetterBlob(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `HireSphere_Offer_Letter_${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloadingOffer(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    setWithdrawing(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await applicationService.withdraw(id, withdrawReason);
      setApplication((prev) => ({
        ...(prev || {}),
        ...res.data.application,
      }));
      setWithdrawModalOpen(false);
      setFeedback({
        type: 'success',
        message: 'Your application has been withdrawn and the hiring team has been notified.',
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
      setWithdrawModalOpen(false);
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  if (!application) {
    return (
      <DashboardLayout>
        <div className="hs-dash-section text-center py-5">
          <h4>Application not found</h4>
          <Link to="/candidate/applications" className="hs-btn-primary mt-3">
            Back to Applications
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const job = application.jobId || {};
  const company = application.companyId || {};
  const isRejected = application.status === 'Rejected';
  const isWithdrawn = application.status === 'Withdrawn';
  const withdrawEligible = canWithdrawApplication(application.status);
  const currentStepIdx = ACTIVE_APPLICATION_STAGES.indexOf(application.status);

  const getStepDate = (stepName) => {
    const entry = (application.statusHistory || []).find((h) => h.status === stepName);
    return entry ? formatShortDate(entry.changedAt) : '';
  };

  return (
    <DashboardLayout>
      <div>
        <Breadcrumb
          items={[
            { label: 'Dashboard', to: '/candidate/dashboard' },
            { label: 'Applications', to: '/candidate/applications' },
            { label: job.title || 'Application Details' },
          ]}
        />

        <div className="hs-dash-welcome-band mb-4 d-flex flex-wrap justify-content-between align-items-end gap-3">
          <div>
            <Link
              to="/candidate/applications"
              className="d-inline-flex align-items-center gap-2 fw-semibold small mb-1"
            >
              <ArrowLeft size={15} />
              Back to Applications
            </Link>
            <h2 className="hs-page-title mb-0">Application Details</h2>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {typeof application.matchScore === 'number' && (
              <span className="hs-status-badge hs-status-shortlisted">
                Skill Match: {application.matchScore}%
              </span>
            )}
            {withdrawEligible && (
              <button
                type="button"
                className="hs-btn-outline hs-btn-sm text-danger"
                onClick={() => setWithdrawModalOpen(true)}
              >
                <XCircle size={15} /> Withdraw Application
              </button>
            )}
          </div>
        </div>

        {feedback.message && (
          <div className={`alert alert-${feedback.type} py-2 small mb-4`}>{feedback.message}</div>
        )}

        <div className="row g-4">
          {/* Left Job & Resume Summary Card */}
          <div className="col-lg-4">
            <div className="hs-dash-section h-100">
              <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
                <CompanyLogo company={company} name={company.name} size="lg" />
                <div className="min-w-0">
                  <h5 className="mb-0">{job.title}</h5>
                  <Link to={`/companies/${company._id}`} className="small hs-text-muted">
                    {company.name}
                  </Link>
                </div>
              </div>

              <div className="d-flex flex-column gap-3 small">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="hs-text-muted d-inline-flex align-items-center gap-2">
                    <Calendar size={15} /> Applied On
                  </span>
                  <span className="fw-semibold">{formatDate(application.appliedAt)}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="hs-text-muted d-inline-flex align-items-center gap-2">
                    <Briefcase size={15} /> Job Type
                  </span>
                  <span className="fw-semibold">{job.jobType}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="hs-text-muted d-inline-flex align-items-center gap-2">
                    <MapPin size={15} /> Location
                  </span>
                  <span className="fw-semibold">{job.workMode || job.location}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="hs-text-muted d-inline-flex align-items-center gap-2">
                    <IndianRupee size={15} /> Salary Range
                  </span>
                  <span className="fw-semibold">{job.salaryDisplay}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="hs-text-muted d-inline-flex align-items-center gap-2">
                    <FileText size={15} /> Resume
                  </span>
                  <a
                    href={resolveAssetUrl(application.resume?.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="fw-semibold text-dark d-inline-flex align-items-center gap-1"
                  >
                    {application.resume?.originalName || 'Resume.pdf'}
                    <Download size={14} />
                  </a>
                </div>
              </div>

              {!withdrawEligible && !isRejected && !isWithdrawn && (
                <div className="hs-card-soft mt-4 small hs-text-muted">
                  Withdrawal is disabled once an interview has been scheduled or final decision is reached.
                </div>
              )}

              {application.status === 'Selected' && (
                <div className="mt-4 pt-3 border-top">
                  <button
                    type="button"
                    className="hs-btn-primary w-100"
                    disabled={downloadingOffer}
                    onClick={handleDownloadOfferLetter}
                  >
                    <Download size={16} />
                    {downloadingOffer ? 'Generating PDF...' : 'Download Official Offer Letter'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 7-Stage Stepper, Skill Match & History */}
          <div className="col-lg-8 d-flex flex-column gap-4">
            <div className="hs-dash-section">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="mb-0">Application Progress (7 Stages)</h4>
                <StatusBadge status={application.status} />
              </div>

              {!isRejected && !isWithdrawn ? (
                <div className="hs-stepper mb-3">
                  {ACTIVE_APPLICATION_STAGES.map((step, idx) => {
                    const isDone = currentStepIdx >= idx;
                    const isCurrent = currentStepIdx === idx;
                    return (
                      <div
                        key={step}
                        className={`hs-step-item ${isDone ? 'done' : ''} ${
                          isCurrent ? 'active' : ''
                        }`}
                      >
                        <div className="hs-step-circle">
                          {isDone ? <Check size={14} strokeWidth={3} /> : idx + 1}
                        </div>
                        <div className="hs-step-label">{step}</div>
                        <div className="hs-step-date">{getStepDate(step)}</div>
                      </div>
                    );
                  })}
                </div>
              ) : isWithdrawn ? (
                <div className="alert alert-secondary small mb-3">
                  You withdrew this application
                  {application.withdrawnAt ? ` on ${formatDate(application.withdrawnAt)}` : ''}.
                  {application.withdrawalReason ? ` Reason: ${application.withdrawalReason}` : ''}
                </div>
              ) : (
                <div className="alert alert-danger small mb-3">
                  This application was not moved forward to selection.
                </div>
              )}

              <div className="hs-info-callout d-flex align-items-start gap-2">
                <Info size={18} className="mt-1 flex-shrink-0" style={{ color: '#2D6CDF' }} />
                <div>
                  {application.recruiterFeedback ? (
                    <>
                      <strong>Recruiter Feedback:</strong> {application.recruiterFeedback}
                    </>
                  ) : (
                    <span>
                      Your application status is currently <strong>{application.status}</strong>. We
                      will notify you immediately whenever the hiring team updates your stage.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(typeof application.matchScore === 'number' ||
              application.matchedSkills?.length > 0 ||
              application.missingSkills?.length > 0) && (
              <div className="hs-dash-section">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0">Skill Match Breakdown</h5>
                  {typeof application.matchScore === 'number' && (
                    <span className="fw-bold" style={{ color: 'var(--hs-apricot)' }}>
                      {application.matchScore}% Match
                    </span>
                  )}
                </div>
                {typeof application.matchScore === 'number' && (
                  <div className="hs-progress-track mb-3">
                    <div
                      className="hs-progress-fill"
                      style={{ width: `${Math.min(100, Math.max(0, application.matchScore))}%` }}
                    />
                  </div>
                )}
                {application.matchedSkills?.length > 0 && (
                  <div className="mb-3">
                    <div className="small fw-semibold mb-2">Matched Skills</div>
                    <div className="d-flex flex-wrap gap-2">
                      {application.matchedSkills.map((skill) => (
                        <span key={skill} className="hs-skill-chip hs-skill-chip-matched">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {application.missingSkills?.length > 0 && (
                  <div>
                    <div className="small fw-semibold mb-2 hs-text-muted">Skills to Highlight</div>
                    <div className="d-flex flex-wrap gap-2">
                      {application.missingSkills.map((skill) => (
                        <span key={skill} className="hs-skill-chip">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Interviews & Timeline History */}
            <div className="hs-dash-section">
              <h5 className="mb-3">Status History &amp; Scheduled Rounds</h5>
              {interviews.length > 0 && (
                <div className="mb-3 d-flex flex-column gap-2">
                  {interviews.map((iv) => {
                    const meetState = getMeetingJoinState(iv);
                    return (
                      <div key={iv._id} className="hs-card-soft">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                          <strong className="small">{iv.round}</strong>
                          <div className="d-flex align-items-center gap-2">
                            <StatusBadge status={meetState.badgeStatus} />
                            <StatusBadge status={iv.status} />
                          </div>
                        </div>
                        <div className="small hs-text-muted mb-2">
                          {formatDate(iv.date)} at {iv.time} ({iv.durationMinutes || 45} mins) •{' '}
                          {iv.interviewType}
                        </div>
                        {meetState.isOnline && iv.status !== 'Cancelled' && (
                          meetState.canJoin ? (
                            <a
                              href={meetState.validUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="hs-btn-primary hs-btn-sm"
                            >
                              <Video size={14} /> Join Interview <ExternalLink size={12} />
                            </a>
                          ) : (
                            <button type="button" disabled className="hs-btn-outline hs-btn-sm">
                              <Video size={14} /> Join Unavailable
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="d-flex flex-column gap-2 small">
                {(application.statusHistory || [])
                  .slice()
                  .reverse()
                  .map((h, i) => (
                    <div
                      key={i}
                      className="d-flex justify-content-between align-items-center border-bottom pb-2"
                    >
                      <div>
                        <span className="fw-semibold">{h.status}</span>
                        {h.note && <span className="hs-text-muted"> — {h.note}</span>}
                      </div>
                      <span className="hs-text-muted">{formatDate(h.changedAt)}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={withdrawModalOpen}
        title="Withdraw Application"
        message={`Are you sure you want to withdraw your application for ${job.title} at ${company.name}? This action notifies the recruiter and cannot be undone.`}
        confirmLabel="Confirm Withdrawal"
        variant="danger"
        loading={withdrawing}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => !withdrawing && setWithdrawModalOpen(false)}
        bodyContent={
          <div>
            <label className="form-label small fw-semibold">Optional Reason</label>
            <textarea
              rows={2}
              className="form-control form-control-sm"
              placeholder="e.g. Accepted another offer or timing changed..."
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
            />
          </div>
        }
      />
    </DashboardLayout>
  );
};

export default ApplicationDetailPage;
