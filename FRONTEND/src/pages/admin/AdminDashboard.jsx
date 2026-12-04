import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  Building2,
  CheckCircle2,
  FileWarning,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import { adminService } from '../../services/adminService';
import { ALL_APPLICATION_STAGES } from '../../config/applicationStages';
import { formatDate } from '../../utils/formatters';

export const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await adminService.getPlatformAnalytics();
        setData(res.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  const o = data?.overview || {};
  const byStatus = data?.applicationsByStatus || {};

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[{ label: 'Admin' }, { label: 'Platform Overview' }]}
        title="Admin Control Center"
        subtitle="Platform-wide analytics, company verifications, job moderation, and audit activity."
      />

      {/* Primary Metrics Grid */}
      <div className="hs-kpi-strip mb-4">
        <div className="hs-stat-card">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="hs-stat-label">Total Users</span>
            <span className="hs-stat-icon">
              <Users size={18} />
            </span>
          </div>
          <div className="hs-stat-value">{o.totalUsers || 0}</div>
          <div className="small hs-text-muted">
            {o.totalCandidates || 0} candidates • {o.totalRecruiters || 0} recruiters
          </div>
        </div>

        <div className="hs-stat-card">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="hs-stat-label">Companies</span>
            <span className="hs-stat-icon">
              <Building2 size={18} />
            </span>
          </div>
          <div className="hs-stat-value">{o.registeredCompanies || 0}</div>
          <div className="small hs-text-accent fw-semibold">
            {o.pendingCompanyVerifications || 0} pending verification
          </div>
        </div>

        <div className="hs-stat-card">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="hs-stat-label">Job Postings</span>
            <span className="hs-stat-icon">
              <Briefcase size={18} />
            </span>
          </div>
          <div className="hs-stat-value">{o.totalJobs || 0}</div>
          <div className="small hs-text-muted">
            {o.activeJobs || 0} active • {o.inactiveJobs || 0} inactive
          </div>
        </div>

        <div className="hs-stat-card">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="hs-stat-label">Applications</span>
            <span className="hs-stat-icon">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="hs-stat-value">{o.totalApplications || 0}</div>
          <div className="small hs-text-muted">
            {o.totalSelected || 0} hired ({o.selectionRate || 0}% rate)
          </div>
        </div>
      </div>

      {/* Quick Action Strip */}
      <div className="row g-3 mb-4">
        <div className="col-md-4 d-flex">
          <Link
            to="/admin/companies"
            className="hs-dash-section hs-card-interactive d-flex justify-content-between align-items-center text-decoration-none w-100 gap-2"
          >
            <div>
              <div className="fw-bold text-dark">Pending Verifications</div>
              <div className="small hs-text-muted">Review company registrations</div>
            </div>
            <span className="hs-status-badge hs-status-review flex-shrink-0">
              {o.pendingCompanyVerifications || 0}
            </span>
          </Link>
        </div>
        <div className="col-md-4 d-flex">
          <Link
            to="/admin/reports"
            className="hs-dash-section hs-card-interactive d-flex justify-content-between align-items-center text-decoration-none w-100 gap-2"
          >
            <div>
              <div className="fw-bold text-dark">Open Reports</div>
              <div className="small hs-text-muted">Review flagged items</div>
            </div>
            <span className="hs-status-badge hs-status-rejected flex-shrink-0">
              <FileWarning size={13} /> {o.openReportsCount || 0}
            </span>
          </Link>
        </div>
        <div className="col-md-4 d-flex">
          <Link
            to="/admin/logs"
            className="hs-dash-section hs-card-interactive d-flex justify-content-between align-items-center text-decoration-none w-100 gap-2"
          >
            <div>
              <div className="fw-bold text-dark">Activity Audit</div>
              <div className="small hs-text-muted">Inspect platform events</div>
            </div>
            <span className="hs-status-badge hs-status-applied flex-shrink-0">
              <Activity size={13} /> Live
            </span>
          </Link>
        </div>
      </div>

      <div className="row g-4">
        {/* Hiring Statistics by Stage */}
        <div className="col-lg-5">
          <div className="hs-dash-section h-100">
            <h5 className="mb-3">Application Stage Distribution</h5>
            <div className="d-flex flex-column gap-3">
              {ALL_APPLICATION_STAGES.map((stage) => {
                const count = byStatus[stage] || 0;
                const total = Math.max(1, o.totalApplications || 1);
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={stage}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{stage}</span>
                      <span className="fw-bold">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="hs-progress-track">
                      <div className="hs-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Platform Activity */}
        <div className="col-lg-7">
          <div className="hs-dash-section h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">Recent Platform Activities</h5>
              <Link to="/admin/logs" className="small fw-semibold">
                Full log →
              </Link>
            </div>
            {!data?.recentActivities?.length ? (
              <p className="small hs-text-muted mb-0">No activity recorded yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.recentActivities.map((act) => (
                  <div
                    key={act._id}
                    className="d-flex justify-content-between align-items-start gap-2 border-bottom pb-2 small"
                  >
                    <div>
                      <div className="fw-semibold">{act.description || act.action}</div>
                      <div className="hs-text-muted">
                        {act.userId?.name || 'System'} ({act.userRole}) • {act.entityType}
                      </div>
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
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
