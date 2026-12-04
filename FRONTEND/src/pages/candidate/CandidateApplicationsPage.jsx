import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronRight } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { applicationService } from '../../services/applicationService';
import { ALL_APPLICATION_STAGES } from '../../config/applicationStages';
import { formatDate } from '../../utils/formatters';

export const CandidateApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await applicationService.getMyApplications(
          statusFilter ? { status: statusFilter } : {}
        );
        setApplications(res.data?.applications || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [statusFilter]);

  return (
    <DashboardLayout>
      <Breadcrumb
        items={[
          { label: 'Dashboard', to: '/candidate/dashboard' },
          { label: 'My Applications' },
        ]}
      />
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h2 className="hs-page-title">My Applications</h2>
          <p className="hs-page-subtitle">
            Track every submitted application and review recruiter updates.
          </p>
        </div>

        <select
          className="form-select form-select-sm"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {ALL_APPLICATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonDashboard />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications found"
          description="Explore open positions and submit your first application."
          action={
            <Link to="/candidate/jobs" className="hs-btn-primary hs-btn-sm">
              Browse Open Jobs
            </Link>
          }
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {applications.map((app) => {
            const company = app.companyId || {};
            const job = app.jobId || {};
            return (
              <Link
                key={app._id}
                to={`/candidate/applications/${app._id}`}
                className="hs-card hs-card-interactive d-block text-decoration-none"
              >
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                  <div className="d-flex align-items-center gap-3">
                    <CompanyLogo company={company} name={company.name} size="md" />
                    <div>
                      <h5 className="mb-1">{job.title || 'Role'}</h5>
                      <div className="small hs-text-muted">
                        {company.name} • {job.workMode || 'Hybrid'} • Applied{' '}
                        {formatDate(app.appliedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-3">
                    {typeof app.matchScore === 'number' && (
                      <span className="hs-status-badge hs-status-shortlisted">
                        {app.matchScore}% Match
                      </span>
                    )}
                    <StatusBadge status={app.status} />
                    <ChevronRight size={18} className="hs-text-muted" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

export default CandidateApplicationsPage;
