import { useEffect, useState } from 'react';
import { FileWarning } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { adminService } from '../../services/adminService';
import { formatDate } from '../../utils/formatters';

export const AdminReportsPage = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await adminService.listReports();
      setReports(res.data.reports || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleAction = async (reportId, status, removeTargetJob = false) => {
    await adminService.updateReport(reportId, {
      status,
      removeTargetJob,
    });
    loadReports();
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Reports' },
        ]}
        title="Reported Content & Users"
        subtitle="Investigate user-submitted reports and remove inappropriate job postings."
      />

      {loading ? (
        <SkeletonDashboard />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          title="No reports submitted"
          description="Platform reports from users will appear here for review."
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {reports.map((r) => (
            <div key={r._id} className="hs-card">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <span className="hs-kicker me-2">{r.targetType}</span>
                  <strong>{r.targetLabel}</strong>
                  <div className="small hs-text-muted mt-1">
                    Reported by {r.reporterId?.name} ({r.reporterId?.email}) on{' '}
                    {formatDate(r.createdAt)}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>

              <div className="small border-top pt-3 mb-0">
                <div>
                  <span className="fw-semibold">Reason:</span> {r.reason}
                </div>
                {r.details && (
                  <div className="mt-1 hs-text-muted">
                    <span className="fw-semibold text-dark">Details:</span> {r.details}
                  </div>
                )}
              </div>

              {r.status === 'Open' && (
                <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
                  {r.targetType === 'Job' && (
                    <button
                      type="button"
                      className="hs-btn-danger"
                      onClick={() => handleAction(r._id, 'Resolved', true)}
                    >
                      Remove Job &amp; Resolve
                    </button>
                  )}
                  <button
                    type="button"
                    className="hs-btn-primary hs-btn-sm"
                    onClick={() => handleAction(r._id, 'Resolved', false)}
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="button"
                    className="hs-btn-outline hs-btn-sm"
                    onClick={() => handleAction(r._id, 'Dismissed', false)}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default AdminReportsPage;
