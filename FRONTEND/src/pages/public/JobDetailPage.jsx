import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Flag,
  MapPin,
  Sparkles,
  Upload,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import CompanyLogo from '../../components/CompanyLogo';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import { profileService } from '../../services/profileService';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { validatePdfFile } from '../../utils/validators';

export const JobDetailPage = ({ inDashboard = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const LayoutWrapper = inDashboard ? DashboardLayout : PublicLayout;
  const backJobsPath = inDashboard ? '/candidate/jobs' : '/jobs';

  const [job, setJob] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [existingApp, setExistingApp] = useState(null);
  const [skillMatch, setSkillMatch] = useState(null);
  const [myProfile, setMyProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Apply modal state
  const [applyOpen, setApplyOpen] = useState(false);
  const [resumeOption, setResumeOption] = useState('saved');
  const [resumeFile, setResumeFile] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState({ type: '', message: '' });

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportMessage, setReportMessage] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await jobService.getJobById(id);
        setJob(res.data.job);
        setIsSaved(Boolean(res.data.isSaved));
        setExistingApp(res.data.existingApplication || null);
        setSkillMatch(res.data.skillMatch || null);

        if (user?.role === 'candidate') {
          const profRes = await profileService.getMyProfile();
          setMyProfile(profRes.data.profile);
          if (!profRes.data.profile?.resume?.url) {
            setResumeOption('upload');
          }
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load job details'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, user]);

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (isSaved) {
      await jobService.removeSavedJob(job._id);
      setIsSaved(false);
    } else {
      await jobService.saveJob(job._id);
      setIsSaved(true);
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setApplyFeedback({ type: '', message: '' });
    try {
      const formData = new FormData();
      formData.append('jobId', job._id);
      formData.append('coverLetter', coverLetter);
      if (resumeOption === 'upload') {
        const pdfError = validatePdfFile(resumeFile);
        if (pdfError) {
          setApplyFeedback({ type: 'danger', message: pdfError });
          setSubmitting(false);
          return;
        }
        formData.append('resume', resumeFile);
      }

      const res = await applicationService.apply(formData);
      setExistingApp(res.data.application);
      setApplyOpen(false);
      setApplyFeedback({
        type: 'success',
        message: 'Application submitted! You can track its progress in your dashboard.',
      });
    } catch (err) {
      setApplyFeedback({
        type: 'danger',
        message: getErrorMessage(err, 'Could not submit application'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminService.createReport({
        targetType: 'Job',
        targetId: job._id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportMessage('Report submitted for admin review.');
      setTimeout(() => {
        setReportOpen(false);
        setReportMessage('');
      }, 1500);
    } catch (err) {
      setReportMessage(getErrorMessage(err, 'Unable to submit report'));
    }
  };

  if (loading) {
    return (
      <LayoutWrapper>
        <div className={inDashboard ? 'py-5' : 'container py-5'}>
          <LoadingSpinner message="Loading role details..." />
        </div>
      </LayoutWrapper>
    );
  }

  if (error || !job) {
    return (
      <LayoutWrapper>
        <div className={inDashboard ? 'py-5' : 'container py-5'}>
          <div className="hs-card text-center py-5">
            <h4>{error || 'Job not found'}</h4>
            <Link to={backJobsPath} className="hs-btn-primary mt-3">
              Back to Jobs
            </Link>
          </div>
        </div>
      </LayoutWrapper>
    );
  }

  const company = job.companyId || {};
  const isExpired =
    new Date(job.applicationDeadline) < new Date(new Date().setHours(0, 0, 0, 0));

  return (
    <LayoutWrapper>
      <section className={inDashboard ? '' : 'hs-section-pad-sm'}>
        <div className={inDashboard ? '' : 'container'}>
          {inDashboard && (
            <Breadcrumb
              items={[
                { label: 'Dashboard', to: '/candidate/dashboard' },
                { label: 'Find Jobs', to: '/candidate/jobs' },
                { label: job.title },
              ]}
            />
          )}
          <Link to={backJobsPath} className="d-inline-flex align-items-center gap-2 fw-semibold mb-3">
            <ArrowLeft size={16} />
            Back to Job Discovery
          </Link>

          {applyFeedback.message && (
            <div className={`alert alert-${applyFeedback.type} mb-3`}>
              {applyFeedback.message}
            </div>
          )}

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="hs-card mb-4">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4 pb-3 border-bottom">
                  <div className="d-flex align-items-start gap-3">
                    <CompanyLogo company={company} size="md" />
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h2 className="mb-0">{job.title}</h2>
                        <StatusBadge status={job.status} />
                       
                      </div>
                      <Link to={`/companies/${company._id}`} className="fw-semibold">
                        {company.name}
                      </Link>
                      <div className="d-flex flex-wrap gap-3 mt-2 small hs-text-muted">
                        <span className="d-inline-flex align-items-center gap-1">
                          <MapPin size={14} /> {job.location} ({job.workMode})
                        </span>
                        <span className="d-inline-flex align-items-center gap-1">
                          <Briefcase size={14} /> {job.jobType} • {job.experienceLevel}
                        </span>
                        <span className="d-inline-flex align-items-center gap-1">
                          <Calendar size={14} /> Apply by {formatDate(job.applicationDeadline)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    {(!user || user.role === 'candidate') && (
                      <button
                        type="button"
                        className="hs-btn-outline hs-btn-sm"
                        onClick={handleToggleSave}
                      >
                        <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                    )}
                    {user && (
                      <button
                        type="button"
                        className="hs-btn-outline hs-btn-sm"
                        onClick={() => setReportOpen(true)}
                      >
                        <Flag size={15} />
                        Report
                      </button>
                    )}
                  </div>
                </div>

               

                <h4 className="mb-2">Role Overview</h4>
                <p className="mb-4" style={{ whiteSpace: 'pre-line' }}>
                  {job.description}
                </p>

                {job.responsibilities?.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-2">Key Responsibilities</h4>
                    <ul className="ps-3 mb-0">
                      {job.responsibilities.map((item, idx) => (
                        <li key={idx} className="mb-2">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.qualifications?.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-2">Qualifications</h4>
                    <ul className="ps-3 mb-0">
                      {job.qualifications.map((item, idx) => (
                        <li key={idx} className="mb-2">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="mb-2">Required Skills</h4>
                  <div className="d-flex flex-wrap gap-2">
                    {(job.requiredSkills || []).map((skill) => {
                      const matched = skillMatch?.matchedSkills?.includes(skill);
                      return (
                        <span
                          key={skill}
                          className={`hs-skill-chip ${matched ? 'hs-skill-chip-matched' : ''}`}
                        >
                          {matched && <CheckCircle2 size={13} />}
                          {skill}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="col-lg-4">
              <div className="hs-card mb-4">
                <h5 className="mb-3">Compensation &amp; Summary</h5>
                <div className="d-flex flex-column gap-2 small mb-4">
                  <div className="d-flex justify-content-between">
                    <span className="hs-text-muted">Salary Range</span>
                    <span className="fw-bold">{job.salaryDisplay || 'Competitive'}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="hs-text-muted">Openings</span>
                    <span className="fw-bold">{job.vacancyCount} position(s)</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="hs-text-muted">Applicants</span>
                    <span className="fw-bold">{job.applicationsCount || 0}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="hs-text-muted">Deadline</span>
                    <span className="fw-bold">{formatDate(job.applicationDeadline)}</span>
                  </div>
                </div>

                {existingApp ? (
                  <div className="hs-info-callout">
                    <div className="fw-bold mb-1">You already applied</div>
                    <div className="small mb-2">
                      Current Status: <StatusBadge status={existingApp.status} />
                    </div>
                    <Link
                      to={`/candidate/applications/${existingApp._id}`}
                      className="small fw-bold"
                    >
                      Track Application Progress →
                    </Link>
                  </div>
                ) : user?.role === 'recruiter' || user?.role === 'admin' ? (
                  <div className="hs-info-callout small">
                    Logged in as {user.role}. Switch to a candidate account to apply.
                  </div>
                ) : job.status !== 'Active' || isExpired ? (
                  <button type="button" className="hs-btn-outline w-100" disabled>
                    {isExpired ? 'Application Deadline Passed' : 'Role Closed'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hs-btn-primary w-100"
                    onClick={() => (user ? setApplyOpen(true) : navigate('/login'))}
                  >
                    {user ? 'Apply for This Role' : 'Login to Apply'}
                  </button>
                )}
              </div>

              {skillMatch && (
                <div className="hs-card mb-4">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <h5 className="mb-0 d-flex align-items-center gap-2">
                      <Sparkles size={17} className="hs-text-accent" />
                      Skill Match Overview
                    </h5>
                    <span className="fw-bold hs-text-accent">{skillMatch.matchScore}%</span>
                  </div>
                  <div className="hs-progress-track mb-3">
                    <div
                      className="hs-progress-fill"
                      style={{ width: `${skillMatch.matchScore}%` }}
                    />
                  </div>
                  {skillMatch.matchedSkills.length > 0 && (
                    <div className="small mb-2">
                      <strong>Matched:</strong> {skillMatch.matchedSkills.join(', ')}
                    </div>
                  )}
                  {skillMatch.missingSkills.length > 0 && (
                    <div className="small hs-text-muted mb-2">
                      <strong>Missing:</strong> {skillMatch.missingSkills.join(', ')}
                    </div>
                  )}
                  <div className="small hs-text-muted">
                    Advisory match based solely on skills listed in your profile.
                  </div>
                </div>
              )}

              <div className="hs-card">
                <h5 className="mb-2">About {company.name}</h5>
                <p className="small mb-3">{company.description?.slice(0, 180)}...</p>
                <Link to={`/companies/${company._id}`} className="hs-btn-outline hs-btn-sm w-100">
                  View Company Profile
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Apply Modal */}
      {applyOpen && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog">
            <h4 className="mb-1">Apply to {job.title}</h4>
            <p className="small hs-text-muted mb-4">{company.name}</p>

            {applyFeedback.message && (
              <div className={`alert alert-${applyFeedback.type}`}>{applyFeedback.message}</div>
            )}

            <form onSubmit={handleApplySubmit}>
              <div className="mb-3">
                <label className="form-label">Select Resume (PDF)</label>
                {myProfile?.resume?.url && (
                  <label className="hs-card-soft d-flex align-items-center gap-2 mb-2">
                    <input
                      type="radio"
                      name="resumeOption"
                      checked={resumeOption === 'saved'}
                      onChange={() => setResumeOption('saved')}
                    />
                    <div>
                      <div className="fw-semibold small">Use saved profile resume</div>
                      <div className="small hs-text-muted">{myProfile.resume.originalName}</div>
                    </div>
                  </label>
                )}

                <label className="hs-card-soft d-flex align-items-center gap-2">
                  <input
                    type="radio"
                    name="resumeOption"
                    checked={resumeOption === 'upload'}
                    onChange={() => setResumeOption('upload')}
                  />
                  <div className="flex-grow-1">
                    <div className="fw-semibold small d-flex align-items-center gap-1">
                      <Upload size={14} /> Upload a new PDF resume (max 2 MB)
                    </div>
                    {resumeOption === 'upload' && (
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="form-control form-control-sm mt-2"
                        onChange={(e) => {
                          const picked = e.target.files?.[0] || null;
                          if (picked) {
                            const pdfError = validatePdfFile(picked);
                            if (pdfError) {
                              setApplyFeedback({ type: 'danger', message: pdfError });
                              e.target.value = '';
                              setResumeFile(null);
                              return;
                            }
                            setApplyFeedback({ type: '', message: '' });
                          }
                          setResumeFile(picked);
                        }}
                      />
                    )}
                  </div>
                </label>
              </div>

              <div className="mb-4">
                <label className="form-label">Cover Letter / Note to Recruiter (Optional)</label>
                <textarea
                  rows={4}
                  className="form-control"
                  placeholder="Share why you are a great fit for this role..."
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setApplyOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hs-btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog" style={{ maxWidth: '480px' }}>
            <h4 className="mb-2">Report Job Listing</h4>
            {reportMessage && <div className="alert alert-info">{reportMessage}</div>}
            <form onSubmit={handleReportSubmit}>
              <div className="mb-3">
                <label className="form-label">Reason</label>
                <select
                  className="form-select"
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                >
                  <option value="">Select a reason</option>
                  <option value="Misleading job details">Misleading job details</option>
                  <option value="Spam or scam posting">Spam or scam posting</option>
                  <option value="Inappropriate content">Inappropriate content</option>
                  <option value="Expired role still active">Expired role still active</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label">Additional Details</label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="hs-btn-outline"
                  onClick={() => setReportOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="hs-btn-primary">
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </LayoutWrapper>
  );
};

export default JobDetailPage;
