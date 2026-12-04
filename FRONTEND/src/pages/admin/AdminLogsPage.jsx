import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import EmptyState from '../../components/EmptyState';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import Pagination from '../../components/Pagination';
import { adminService } from '../../services/adminService';
import { formatDate } from '../../utils/formatters';

export const AdminLogsPage = () => {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminService.getLogs({ page, limit: 20 });
        setLogs(res.data.logs || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page]);

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Activity Logs' },
        ]}
        title="Platform Activity Logs"
        subtitle="Chronological audit trail of key actions across users, companies, jobs, and interviews."
      />

      {loading ? (
        <SkeletonDashboard />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activity logged yet"
          description="Audit events across users, jobs, companies, and interviews will appear here."
        />
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Actor</th>
                  <th>Entity</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td className="fw-bold small text-nowrap">{log.action}</td>
                    <td>{log.description}</td>
                    <td>
                      <div className="fw-semibold">{log.userId?.name || 'System'}</div>
                      <div className="small hs-text-muted text-capitalize">{log.userRole}</div>
                    </td>
                    <td className="text-nowrap">{log.entityType}</td>
                    <td className="small hs-text-muted text-nowrap">
                      {formatDate(log.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </DashboardLayout>
  );
};

export default AdminLogsPage;
