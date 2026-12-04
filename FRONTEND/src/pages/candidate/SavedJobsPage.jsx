import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import JobCard from '../../components/JobCard';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import { jobService } from '../../services/jobService';

export const SavedJobsPage = () => {
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await jobService.getSavedJobs();
        setSavedJobs(res.data?.savedJobs || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleRemove = async (job) => {
    await jobService.removeSavedJob(job._id);
    setSavedJobs((prev) => prev.filter((item) => item.jobId._id !== job._id));
  };

  return (
    <DashboardLayout>
      <Breadcrumb
        items={[
          { label: 'Dashboard', to: '/candidate/dashboard' },
          { label: 'Saved Jobs' },
        ]}
      />
      <div className="mb-4">
        <h2 className="hs-page-title">Saved Jobs</h2>
        <p className="hs-page-subtitle">Roles you bookmarked to review and apply later.</p>
      </div>

      {loading ? (
        <SkeletonDashboard />
      ) : savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark openings from Job Discovery to keep track of them here."
          action={
            <Link to="/candidate/jobs" className="hs-btn-primary hs-btn-sm">
              Discover Jobs
            </Link>
          }
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {savedJobs.map((item) => (
            <JobCard
              key={item._id}
              job={{ ...item.jobId, isSaved: true }}
              jobDetailBasePath="/candidate/jobs"
              onToggleSave={handleRemove}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default SavedJobsPage;
