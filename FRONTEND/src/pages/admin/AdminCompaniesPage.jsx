import { useEffect, useState, useCallback } from 'react';
import { Building2, Check, X } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import DashboardToolbar from '../../components/DashboardToolbar';
import CompanyLogo from '../../components/CompanyLogo';
import EmptyState from '../../components/EmptyState';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import { adminService } from '../../services/adminService';

export const AdminCompaniesPage = () => {
  const [companies, setCompanies] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.listCompanies(
        filterStatus ? { verificationStatus: filterStatus } : {}
      );
      setCompanies(res.data.companies || []);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handleVerify = async (companyId, verificationStatus) => {
    const verificationNotes =
      verificationStatus === 'rejected'
        ? window.prompt('Reason for rejecting company verification:') || 'Details incomplete'
        : 'Verified by HireSphere admin';

    await adminService.verifyCompany(companyId, { verificationStatus, verificationNotes });
    loadCompanies();
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Companies' },
        ]}
        title="Company Verifications"
        subtitle="Approve or reject employer registrations before their openings go public."
      />

      <DashboardToolbar>
        <div className="row g-3 align-items-end justify-content-between">
          <div className="col-md-5 col-lg-4">
            <label className="form-label">Verification Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All Companies</option>
              <option value="pending">Pending Verification</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div className="col-auto">
            <span className="small hs-text-muted fw-semibold">
              {companies.length} {companies.length === 1 ? 'company' : 'companies'} shown
            </span>
          </div>
        </div>
      </DashboardToolbar>

      {loading ? (
        <SkeletonDashboard />
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No company records match this filter"
          description="Select All Companies to view every employer profile on the platform."
        />
      ) : (
        <div className="dashboard-table-card">
          <div className="table-responsive">
            <table className="table hs-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Recruiter</th>
                  <th>Industry &amp; Location</th>
                  <th>Status</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <CompanyLogo company={c} name={c.name} size="sm" />
                        <div className="min-w-0">
                          <div className="fw-bold">{c.name}</div>
                          {c.website && (
                            <a
                              href={c.website}
                              target="_blank"
                              rel="noreferrer"
                              className="small hs-cell-truncate"
                            >
                              {c.website}
                            </a>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold">
                        {c.recruiterId?.name ||
                          (c.isCuratedProfile ? 'Featured Company Profile' : 'Employer Account')}
                      </div>
                      <div className="small hs-text-muted hs-cell-truncate">
                        {c.recruiterId?.email || c.legalName || 'Curated public directory'}
                      </div>
                    </td>
                    <td>
                      <div>{c.industry}</div>
                      <div className="small hs-text-muted">{c.location}</div>
                    </td>
                    <td>
                      <StatusBadge status={c.verificationStatus} />
                    </td>
                    <td>
                      <div className="hs-table-actions">
                        {c.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            className="hs-btn-success"
                            onClick={() => handleVerify(c._id, 'verified')}
                          >
                            <Check size={14} /> Approve
                          </button>
                        )}
                        {c.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            className="hs-btn-outline-danger"
                            onClick={() => handleVerify(c._id, 'rejected')}
                          >
                            <X size={14} /> Reject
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

export default AdminCompaniesPage;
