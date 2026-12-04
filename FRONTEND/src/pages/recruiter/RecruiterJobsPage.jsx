import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Edit3, PlusCircle, Trash2, Users, XCircle } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { jobService } from '../../services/jobService';
import { formatDate } from '../../utils/formatters';

export const RecruiterJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await jobService.getRecruiterJobs();
      setJobs(res.data?.jobs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleCloseJob = async (jobId) => {
    await jobService.closeJob(jobId);
    loadJobs();
  };

  const handleDeleteJob = async () => {
    if (!deleteTarget) return;
    await jobService.deleteJob(deleteTarget._id);
    setDeleteTarget(null);
    loadJobs();
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/recruiter/dashboard' },
          { label: 'Manage Jobs' },
        ]}
        title="Manage Job Postings"
        subtitle="Create, edit, close, or review applicants for your company openings."
        actions={
          <Link to="/recruiter/jobs/new" className="hs-btn-primary hs-btn-sm">
            <PlusCircle size={15} /> Create Job Posting
          </Link>
        }
      />

      {loading ? (
        <SkeletonDashboard />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job postings yet"
          description="Publish your first opening to start receiving candidate applications."
          action={
            <Link to="/recruiter/jobs/new" className="hs-btn-primary hs-btn-sm">
              Post a Job
            </Link>
          }
        />
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Role &amp; Location</th>
                  <th>Type / Salary</th>
                  <th>Deadline</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job._id}>
                    <td>
                      <div className="fw-bold">{job.title}</div>
                      <div className="small hs-text-muted">
                        {job.workMode} • {job.location}
                      </div>
                    </td>
                    <td>
                      <div>{job.jobType}</div>
                      <div className="small hs-text-muted">{job.salaryDisplay}</div>
                    </td>
                    <td className="text-nowrap">{formatDate(job.applicationDeadline)}</td>
                    <td>
                      <Link
                        to={`/recruiter/jobs/${job._id}/applicants`}
                        className="hs-btn-outline hs-btn-sm"
                      >
                        <Users size={14} /> {job.applicationsCount || 0}
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td>
                      <div className="hs-table-actions">
                        <Link
                          to={`/recruiter/jobs/${job._id}/edit`}
                          className="hs-btn-outline hs-btn-sm"
                          title="Edit"
                          aria-label={`Edit ${job.title}`}
                        >
                          <Edit3 size={14} />
                        </Link>
                        {job.status === 'Active' && (
                          <button
                            type="button"
                            className="hs-btn-outline-warning"
                            title="Close Job"
                            aria-label={`Close ${job.title}`}
                            onClick={() => handleCloseJob(job._id)}
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="hs-btn-outline-danger"
                          title="Delete Job"
                          aria-label={`Delete ${job.title}`}
                          onClick={() => setDeleteTarget(job)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Job Posting?"
        message={`Deleting "${deleteTarget?.title}" will permanently remove this job and its associated applications.`}
        confirmLabel="Delete Job"
        onConfirm={handleDeleteJob}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default RecruiterJobsPage;
