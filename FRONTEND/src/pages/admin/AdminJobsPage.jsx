import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import DashboardToolbar from '../../components/DashboardToolbar';
import CompanyLogo from '../../components/CompanyLogo';
import EmptyState from '../../components/EmptyState';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import { adminService } from '../../services/adminService';

export const AdminJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.listJobs(statusFilter ? { status: statusFilter } : {});
      setJobs(res.data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleModerate = async (jobId, status) => {
    await adminService.moderateJob(jobId, { status });
    loadJobs();
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Job Moderation' },
        ]}
        title="Job Moderation"
        subtitle="Approve pending postings, remove inappropriate roles, or monitor active listings."
      />

      <DashboardToolbar>
        <div className="row g-3 align-items-end justify-content-between">
          <div className="col-md-5 col-lg-4">
            <label className="form-label">Job Status</label>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Closed">Closed</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div className="col-auto">
            <span className="small hs-text-muted fw-semibold">
              {jobs.length} {jobs.length === 1 ? 'listing' : 'listings'} found
            </span>
          </div>
        </div>
      </DashboardToolbar>

      {loading ? (
        <SkeletonDashboard />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No jobs match the selected status"
          description="Switch the status filter to All Statuses to inspect every job posting."
        />
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Job Role</th>
                  <th>Company &amp; Recruiter</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th>Moderation</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job._id}>
                    <td>
                      <Link to={`/jobs/${job._id}`} className="fw-bold text-dark">
                        {job.title}
                      </Link>
                      <div className="small hs-text-muted">
                        {job.workMode} • {job.location}
                      </div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <CompanyLogo
                          company={job.companyId}
                          name={job.companyId?.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="fw-semibold">{job.companyId?.name}</div>
                          <div className="small hs-text-muted hs-cell-truncate">
                            {job.recruiterId?.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{job.applicationsCount || 0}</td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td>
                      <div className="hs-table-actions">
                        {job.status !== 'Active' && (
                          <button
                            type="button"
                            className="hs-btn-outline-success"
                            onClick={() => handleModerate(job._id, 'Active')}
                          >
                            Approve
                          </button>
                        )}
                        {job.status !== 'Rejected' && (
                          <button
                            type="button"
                            className="hs-btn-outline-danger"
                            title="Reject / Remove Job"
                            onClick={() => handleModerate(job._id, 'Rejected')}
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminJobsPage;
