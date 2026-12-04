import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  PlusCircle,
  Star,
  Users,
  Video,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import AnimatedNumber from '../../components/AnimatedNumber';
import GoogleCalendarConnectionCard from '../../components/GoogleCalendarConnectionCard';
import { adminService } from '../../services/adminService';
import { companyService } from '../../services/companyService';
import { interviewService } from '../../services/interviewService';
import { calendarService } from '../../services/calendarService';
import { ACTIVE_APPLICATION_STAGES } from '../../config/applicationStages';
import { formatDate } from '../../utils/formatters';
import { getMeetingJoinState } from '../../utils/meetingUtils';

export const RecruiterDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [company, setCompany] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [googleStatus, setGoogleStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const [anaRes, compRes, intRes, gRes] = await Promise.all([
        adminService.getRecruiterAnalytics(),
        companyService.getMyCompany(),
        interviewService.getMyInterviews(),
        calendarService.getGoogleStatus().catch(() => ({ data: null })),
      ]);
      setAnalytics(anaRes.data);
      setCompany(compRes.data.company);
      setInterviews((intRes.data?.interviews || []).slice(0, 4));
      setGoogleStatus(gRes?.data || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  const s = analytics?.summary || {};
  const byStatus = analytics?.applicationsByStatus || {};
  const funnelStages = ACTIVE_APPLICATION_STAGES;
  const maxStage = Math.max(1, ...funnelStages.map((st) => byStatus[st] || 0));

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[{ label: 'Recruiter' }, { label: 'Dashboard' }]}
        leading={company && <CompanyLogo company={company} name={company.name} size="lg" />}
        title="Recruiter Overview"
        subtitle={`${company ? `${company.name} • ` : ''}Monitor hiring pipeline velocity, jobs, and upcoming interviews.`}
        actions={
          <>
            <Link to="/recruiter/pipeline" className="hs-btn-outline hs-btn-sm">
              <Users size={15} /> Candidate Pipeline
            </Link>
            <Link to="/recruiter/jobs/new" className="hs-btn-primary hs-btn-sm">
              <PlusCircle size={15} /> Post New Job
            </Link>
          </>
        }
      />

      {!company && (
        <div className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <span>
            Register your company profile first so candidates and administrators can verify your
            employer brand.
          </span>
          <Link to="/recruiter/company" className="hs-btn-primary hs-btn-sm">
            <Building2 size={14} /> Register Company
          </Link>
        </div>
      )}

      {company && company.verificationStatus !== 'verified' && (
        <div className="hs-info-callout mb-4 d-flex justify-content-between align-items-center">
          <span>
            Company <strong>{company.name}</strong> verification status:{' '}
            <StatusBadge status={company.verificationStatus} />
          </span>
          <Link to="/recruiter/company" className="small fw-semibold">
            View details →
          </Link>
        </div>
      )}

      {googleStatus && (
        <div className="mb-4">
          <GoogleCalendarConnectionCard
            status={googleStatus}
            onStatusChange={loadDashboard}
            returnTo="/recruiter/dashboard"
          />
        </div>
      )}

      {/* Executive Pipeline KPI Strip */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Active Jobs</span>
              <span className="hs-stat-icon">
                <Briefcase size={17} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={s.activeJobs || 0} />
            </div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Applications</span>
              <span className="hs-stat-icon">
                <Users size={17} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={s.totalApplications || 0} />
            </div>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl">
          <div className="hs-stat-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Shortlisted</span>
              <span className="hs-stat-icon">
                <Star size={17} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={s.shortlistedCandidates || 0} />
            </div>
          </div>
        </div>
        <div className="col-6 col-md-6 col-xl">
          <div className="hs-stat-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Interviews</span>
              <span className="hs-stat-icon">
                <Calendar size={17} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={s.interviewsScheduled || 0} />
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl">
          <div className="hs-stat-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Selection Rate</span>
              <span className="hs-stat-icon">
                <CheckCircle2 size={17} />
              </span>
            </div>
            <div className="hs-stat-value">{s.selectionRate || 0}%</div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Funnel Breakdown */}
        <div className="col-lg-5">
          <div className="hs-dash-section h-100">
            <h5 className="mb-3">Hiring Funnel Breakdown (7 Stages)</h5>
            <div className="d-flex flex-column gap-3">
              {funnelStages.map((stage) => {
                const count = byStatus[stage] || 0;
                const widthPct = Math.round((count / maxStage) * 100);
                return (
                  <div key={stage}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{stage}</span>
                      <span className="fw-bold">{count}</span>
                    </div>
                    <div className="hs-progress-track">
                      <div className="hs-progress-fill" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="d-flex justify-content-between gap-2 pt-3 mt-3 border-top small hs-text-muted">
              <span>
                Rejected: <strong className="text-dark">{byStatus.Rejected || 0}</strong>
              </span>
              <span>
                Withdrawn: <strong className="text-dark">{byStatus.Withdrawn || 0}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Upcoming Interviews + Activity */}
        <div className="col-lg-7 d-flex flex-column gap-4">
          <div className="hs-dash-section">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Upcoming Interviews</h5>
              <Link to="/recruiter/interviews" className="small fw-semibold">
                Manage all →
              </Link>
            </div>
            {interviews.length === 0 ? (
              <p className="small hs-text-muted mb-0">
                No interviews scheduled yet. Schedule interviews from your Candidate Pipeline.
              </p>
            ) : (
              <div className="row g-3">
                {interviews.map((iv) => {
                  const meetState = getMeetingJoinState(iv);
                  return (
                    <div
                      key={iv._id}
                      className={interviews.length === 1 ? 'col-12' : 'col-sm-6'}
                    >
                      <div className="hs-card-soft h-100 d-flex flex-column justify-content-between gap-2">
                        <div>
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                            <div className="fw-bold small">{iv.candidateId?.name}</div>
                            <StatusBadge status={meetState.badgeStatus} />
                          </div>
                          <div className="small hs-text-muted mb-1">
                            {iv.jobId?.title} • {iv.round}
                          </div>
                          <div className="small fw-semibold d-flex align-items-center gap-1">
                            <Clock size={13} className="hs-text-accent" />
                            {formatDate(iv.date)} at {iv.time}
                          </div>
                        </div>
                        {meetState.isOnline && iv.status !== 'Cancelled' && (
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            {meetState.canJoin ? (
                              <a
                                href={meetState.validUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="hs-btn-outline hs-btn-sm align-self-start"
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
                                <Link to="/recruiter/interviews" className="small fw-semibold">
                                  Generate Meet →
                                </Link>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hs-dash-section">
            <h5 className="mb-3">Recent Recruitment Activity</h5>
            {!analytics?.recentActivities?.length ? (
              <p className="small hs-text-muted mb-0">No activity recorded yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {analytics.recentActivities.slice(0, 5).map((act) => (
                  <div
                    key={act._id}
                    className="d-flex justify-content-between align-items-start gap-2 border-bottom pb-2 small"
                  >
                    <div>
                      <div className="fw-semibold">{act.description || act.action}</div>
                      <div className="hs-text-muted">{act.entityType}</div>
                    </div>
                    <span className="hs-text-muted flex-shrink-0">
                      {formatDate(act.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Applications Per Job Table */}
        <div className="col-12">
          <div className="hs-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Job Performance</h5>
              <Link to="/recruiter/pipeline" className="small fw-semibold">
                Open Kanban Pipeline →
              </Link>
            </div>
            {!analytics?.applicationsPerJob?.length ? (
              <p className="small hs-text-muted mb-0">
                No applications received across your jobs yet.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table hs-table">
                  <thead>
                    <tr>
                      <th>Job Role</th>
                      <th>Status</th>
                      <th>Applications</th>
                      <th>Shortlisted</th>
                      <th>Interviewed</th>
                      <th>Selected</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.applicationsPerJob.map((row) => (
                      <tr key={row._id}>
                        <td className="fw-semibold">{row.title}</td>
                        <td>
                          <StatusBadge status={row.status} />
                        </td>
                        <td>{row.totalApplications}</td>
                        <td>{row.shortlisted}</td>
                        <td>{row.interviewed}</td>
                        <td>{row.selected}</td>
                        <td>
                          <Link
                            to={`/recruiter/jobs/${row._id}/applicants`}
                            className="hs-btn-outline hs-btn-sm"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default RecruiterDashboard;
