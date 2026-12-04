import { useEffect, useState, useCallback } from 'react';
import { Users } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import DashboardToolbar from '../../components/DashboardToolbar';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import { adminService } from '../../services/adminService';
import { formatDate } from '../../utils/formatters';

export const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ role: '', status: '', search: '', page: 1 });
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.listUsers({
        ...(filters.role ? { role: filters.role } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search ? { search: filters.search } : {}),
        page: filters.page,
        limit: 12,
      });
      setUsers(res.data.users || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (userId, status) => {
    await adminService.updateUserStatus(userId, status);
    loadUsers();
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Users' },
        ]}
        title="User Account Management"
        subtitle="View candidates and recruiters, and suspend, deactivate, or reactivate accounts."
      />

      <DashboardToolbar>
        <div className="row g-3 align-items-end">
          <div className="col-md-5">
            <label className="form-label">Search Users</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name or email..."
              value={filters.search}
              onChange={(e) =>
                setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
              }
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={filters.role}
              onChange={(e) => setFilters((p) => ({ ...p, role: e.target.value, page: 1 }))}
            >
              <option value="">All Roles</option>
              <option value="candidate">Candidates</option>
              <option value="recruiter">Recruiters</option>
              <option value="admin">Admins</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label">Account Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) =>
                setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
              }
            >
              <option value="">All Account Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>
        </div>
      </DashboardToolbar>

      {loading ? (
        <SkeletonDashboard />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No user accounts match your filters"
          description="Try clearing your search query or adjusting the role and status filters."
        />
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="fw-bold">{u.name}</div>
                      <div className="small hs-text-muted hs-cell-truncate">{u.email}</div>
                    </td>
                    <td className="text-capitalize fw-semibold">{u.role}</td>
                    <td className="text-nowrap">{formatDate(u.createdAt)}</td>
                    <td>
                      <StatusBadge status={u.status} />
                    </td>
                    <td>
                      {u.role !== 'admin' ? (
                        <div className="hs-table-actions">
                          {u.status !== 'active' && (
                            <button
                              type="button"
                              className="hs-btn-outline-success"
                              onClick={() => handleStatusChange(u._id, 'active')}
                            >
                              Reactivate
                            </button>
                          )}
                          {u.status === 'active' && (
                            <button
                              type="button"
                              className="hs-btn-outline-warning"
                              onClick={() => handleStatusChange(u._id, 'suspended')}
                            >
                              Suspend
                            </button>
                          )}
                          {u.status !== 'deactivated' && (
                            <button
                              type="button"
                              className="hs-btn-outline-danger"
                              onClick={() => handleStatusChange(u._id, 'deactivated')}
                            >
                              Deactivate
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="small hs-text-muted">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={(nextPage) => setFilters((p) => ({ ...p, page: nextPage }))}
      />
    </DashboardLayout>
  );
};

export default AdminUsersPage;
