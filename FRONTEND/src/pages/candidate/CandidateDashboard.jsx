import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Video,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import AnimatedNumber from '../../components/AnimatedNumber';
import RecommendedJobsCarousel from '../../components/RecommendedJobsCarousel';
import { adminService } from '../../services/adminService';
import { profileService } from '../../services/profileService';
import { jobService } from '../../services/jobService';
import { applicationService } from '../../services/applicationService';
import { STAGE_PROGRESS_PCT } from '../../config/applicationStages';
import { formatDate } from '../../utils/formatters';
import { getMeetingJoinState } from '../../utils/meetingUtils';

export const CandidateDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const { items: notifications } = useSelector((state) => state.notifications);

  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [savingId, setSavingId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [statsRes, profRes, recRes, appsRes, savedRes] = await Promise.all([
          adminService.getCandidateStats(),
          profileService.getMyProfile(),
          jobService.getRecommended(),
          applicationService.getMyApplications(),
          jobService.getSavedJobs(),
        ]);
        setStats(statsRes.data);
        setProfile(profRes.data.profile);
        setRecommended(recRes.data.jobs || []);
        setRecentApps((appsRes.data?.applications || []).slice(0, 5));
        setSavedJobs((savedRes.data?.savedJobs || []).slice(0, 4));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const handleToggleSave = async (jobId) => {
    setSavingId(jobId);
    try {
      const res = await jobService.toggleSaveJob(jobId);
      const isSaved = Boolean(res.data?.saved);
      setRecommended((prev) =>
        prev.map((j) => (j._id === jobId ? { ...j, isSaved } : j))
      );
      const savedRes = await jobService.getSavedJobs();
      setSavedJobs((savedRes.data?.savedJobs || []).slice(0, 4));
    } finally {
      setSavingId(null);
    }
  };

  const readinessBreakdown = useMemo(() => {
    if (!profile) {
      return { sections: [], missing: [] };
    }
    const hasPersonal = Boolean(
      profile.headline?.trim() && profile.phone?.trim() && profile.location?.trim() && profile.bio?.trim()
    );
    const hasResume = Boolean(profile.resume?.url);
    const hasEducation = Array.isArray(profile.education) && profile.education.length > 0;
    const hasExperience =
      (Array.isArray(profile.experience) && profile.experience.length > 0) ||
      (Array.isArray(profile.projects) && profile.projects.length > 0);
    const hasSkills = Array.isArray(profile.skills) && profile.skills.length >= 3;

    const sections = [
      { key: 'resume', label: 'PDF Resume Upload', done: hasResume, actionText: 'Upload PDF' },
      { key: 'personal', label: 'Personal & Bio Info', done: hasPersonal, actionText: 'Update Details' },
      { key: 'skills', label: 'Skills (3+ required)', done: hasSkills, actionText: 'Add Skills' },
      { key: 'education', label: 'Education History', done: hasEducation, actionText: 'Add Education' },
      { key: 'experience', label: 'Experience or Projects', done: hasExperience, actionText: 'Add Experience' },
    ];

    const missing = sections.filter((s) => !s.done);
    return { sections, missing };
  }, [profile]);

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  const byStatus = stats?.applicationsByStatus || {};
  const completion = profile?.profileCompletion || 0;
  const activeStageCount =
    (byStatus.Shortlisted || 0) +
    (byStatus['Aptitude Round'] || 0) +
    (byStatus['Technical Round'] || 0);

  return (
    <DashboardLayout>
      <div>
        <Breadcrumb items={[{ label: 'Candidate' }, { label: 'Dashboard' }]} />

        {/* Welcome Band */}
        <section className="hs-dash-welcome-band mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="hs-section-label mb-1">Candidate Workspace</div>
              <h2 className="hs-page-title mb-1">
                Welcome back, {user?.name?.split(' ')[0]}
              </h2>
              <p className="hs-page-subtitle mb-0">
                Track every stage of your hiring journey, interview links, and matched roles.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/candidate/profile" className="hs-btn-outline hs-btn-sm">
                <FileText size={15} /> Resume &amp; Profile
              </Link>
              <Link to="/candidate/jobs" className="hs-btn-primary hs-btn-sm">
                Browse Open Jobs <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* Top KPI Strip */}
        <section className="hs-kpi-strip mb-4">
          <div className="hs-stat-card">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Applications</span>
              <span className="hs-stat-icon">
                <Briefcase size={18} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={stats?.totalApplications || 0} />
            </div>
            <div className="small hs-text-muted mt-1">
              {byStatus.Selected || 0} selected • {byStatus.Withdrawn || 0} withdrawn
            </div>
          </div>

          <div className="hs-stat-card">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Shortlisted &amp; Rounds</span>
              <span className="hs-stat-icon">
                <CheckCircle2 size={18} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={activeStageCount} />
            </div>
            <div className="small hs-text-muted mt-1">
              Shortlisted, Aptitude &amp; Tech rounds
            </div>
          </div>

          <div className="hs-stat-card">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Interviews</span>
              <span className="hs-stat-icon">
                <Calendar size={18} />
              </span>
            </div>
            <div className="hs-stat-value">
              <AnimatedNumber value={stats?.upcomingInterviews?.length || 0} />
            </div>
            <div className="small hs-text-muted mt-1">Upcoming scheduled slots</div>
          </div>

          <div className="hs-stat-card">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="hs-stat-label">Profile Readiness</span>
              <span className="hs-stat-icon">
                <FileText size={18} />
              </span>
            </div>
            <div className="hs-stat-value">{completion}%</div>
            <div className="small hs-text-muted mt-1">
              {profile?.resume?.originalName ? 'Resume attached' : 'Resume pending'}
            </div>
          </div>
        </section>

        {/* Detailed Profile & Resume Readiness Section */}
        <section className="hs-dash-section mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <h4 className="mb-1">Profile &amp; Resume Readiness</h4>
              <div className="small hs-text-muted">
                {profile?.resume?.originalName
                  ? `Active PDF Resume: ${profile.resume.originalName}`
                  : 'Upload a PDF resume to autofill your profile and apply quickly.'}
              </div>
            </div>
            <Link to="/candidate/profile" className="hs-btn-outline hs-btn-sm">
              Manage Profile &amp; Resume
            </Link>
          </div>

          <div className="d-flex align-items-center gap-3 mb-3">
            <div className="hs-progress-track flex-grow-1">
              <div className="hs-progress-fill" style={{ width: `${completion}%` }} />
            </div>
            <span className="fw-bold small">{completion}% Complete</span>
          </div>

          <div className="row g-2">
            {readinessBreakdown.sections.map((item) => (
              <div key={item.key} className="col-sm-6 col-xl-4">
                <Link
                  to="/candidate/profile"
                  className="hs-card-soft d-flex align-items-center justify-content-between gap-2 text-decoration-none py-2 px-3"
                >
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    {item.done ? (
                      <CheckCircle2 size={16} className="text-success flex-shrink-0" />
                    ) : (
                      <AlertCircle size={16} className="hs-text-accent flex-shrink-0" />
                    )}
                    <span className="small fw-semibold text-dark text-truncate">{item.label}</span>
                  </div>
                  <span className="small hs-text-muted flex-shrink-0">
                    {item.done ? 'Ready' : `${item.actionText} →`}
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Recommended Jobs Carousel (Arrow-Only Navigation) */}
        <div className="mb-4">
          <RecommendedJobsCarousel
            jobs={recommended}
            savingId={savingId}
            onToggleSave={handleToggleSave}
            jobDetailBasePath="/candidate/jobs"
            viewAllTo="/candidate/jobs"
          />
        </div>

        {/* Lower Composed Workspace Grid */}
        <div className="row g-4">
          {/* Left: Recent Application Progress */}
          <div className="col-lg-7">
            <div className="hs-dash-section h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Recent Application Progress</h5>
                <Link to="/candidate/applications" className="small fw-semibold">
                  All applications →
                </Link>
              </div>
              {recentApps.length === 0 ? (
                <p className="small hs-text-muted mb-0">
                  You have not applied to any roles yet. Explore open positions to get started.
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {recentApps.map((app) => {
                    const pct = STAGE_PROGRESS_PCT[app.status] || 15;
                    return (
                      <Link
                        key={app._id}
                        to={`/candidate/applications/${app._id}`}
                        className="hs-card-soft d-block text-decoration-none"
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                          <div className="d-flex align-items-center gap-3 min-w-0">
                            <CompanyLogo
                              company={app.companyId}
                              name={app.companyId?.name}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="fw-bold text-dark small text-truncate">
                                {app.jobId?.title}
                              </div>
                              <div className="small hs-text-muted">
                                {app.companyId?.name} • Applied {formatDate(app.appliedAt)}
                              </div>
                            </div>
                          </div>
                          <StatusBadge status={app.status} />
                        </div>
                        <div className="hs-progress-track">
                          <div className="hs-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Upcoming Interviews, Saved Jobs, Notifications */}
          <div className="col-lg-5 d-flex flex-column gap-4">
            <div className="hs-dash-section">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Upcoming Interviews</h5>
                <Link to="/candidate/interviews" className="small fw-semibold">
                  View all →
                </Link>
              </div>
              {!stats?.upcomingInterviews?.length ? (
                <p className="small hs-text-muted mb-0">
                  No upcoming interviews scheduled yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {stats.upcomingInterviews.map((item) => {
                    const meetState = getMeetingJoinState(item);
                    return (
                      <div key={item._id} className="hs-card-soft">
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                          <div className="fw-bold small">{item.jobId?.title}</div>
                          <StatusBadge status={meetState.badgeStatus} />
                        </div>
                        <div className="small hs-text-muted mb-1">
                          {item.jobId?.companyId?.name} • {item.round}
                        </div>
                        <div className="small fw-semibold mb-2">
                          {formatDate(item.date)} at {item.time} ({item.durationMinutes || 45} mins •{' '}
                          {item.interviewType})
                        </div>
                        {meetState.isOnline && item.status !== 'Cancelled' && (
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
            </div>

            <div className="hs-dash-section">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 d-flex align-items-center gap-2">
                  <Bookmark size={16} className="hs-text-accent" /> Saved Jobs
                </h5>
                <Link to="/candidate/saved-jobs" className="small fw-semibold">
                  View all →
                </Link>
              </div>
              {savedJobs.length === 0 ? (
                <p className="small hs-text-muted mb-0">No saved jobs yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {savedJobs.map((item) => (
                    <Link
                      key={item._id}
                      to={`/candidate/jobs/${item.jobId?._id}`}
                      className="hs-card-soft d-block text-decoration-none"
                    >
                      <div className="fw-bold small text-dark">{item.jobId?.title}</div>
                      <div className="small hs-text-muted">
                        {item.jobId?.companyId?.name} • {item.jobId?.salaryDisplay}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="hs-dash-section">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 d-flex align-items-center gap-2">
                  <Bell size={16} className="hs-text-accent" /> Notifications
                </h5>
                <Link to="/candidate/notifications" className="small fw-semibold">
                  View all →
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="small hs-text-muted mb-0">No notifications yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {notifications.slice(0, 3).map((n) => (
                    <div key={n._id} className="border-bottom pb-2 small">
                      <div className="fw-semibold">{n.title}</div>
                      <div className="hs-text-muted">{n.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CandidateDashboard;
