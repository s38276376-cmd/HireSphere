import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Building2, Upload } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import CompanyCover from '../../components/CompanyCover';
import CompanyLogo from '../../components/CompanyLogo';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import StatusBadge from '../../components/StatusBadge';
import { companyService } from '../../services/companyService';
import { getErrorMessage } from '../../services/api';
import { setCompanyState } from '../../redux/authSlice';

export const CompanyManagementPage = () => {
  const dispatch = useDispatch();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    name: '',
    industry: '',
    location: '',
    website: '',
    careersUrl: '',
    coverImage: '',
    size: '51-200',
    foundedYear: '',
    description: '',
  });
  const [logoFile, setLogoFile] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await companyService.getMyCompany();
        const c = res.data.company;
        if (c) {
          setCompany(c);
          setForm({
            name: c.name || '',
            industry: c.industry || '',
            location: c.location || '',
            website: c.website || '',
            careersUrl: c.careersUrl || '',
            coverImage: c.coverImage || '',
            size: c.size || '51-200',
            foundedYear: c.foundedYear || '',
            description: c.description || '',
          });
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, v);
      });
      if (logoFile) {
        fd.append('logo', logoFile);
      }

      const res = company
        ? await companyService.updateMyCompany(fd)
        : await companyService.registerCompany(fd);

      setCompany(res.data.company);
      dispatch(setCompanyState(res.data.company));
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/recruiter/dashboard' },
          { label: 'Company Profile' },
        ]}
        title={company ? 'Company Profile' : 'Register Your Company'}
        subtitle="Manage your employer brand, official logo, cover visual, and verification status."
        actions={company && <StatusBadge status={company.verificationStatus} />}
      />

      {company?.verificationNotes && (
        <div className="hs-info-callout mb-4">
          <strong>Admin Verification Notes:</strong> {company.verificationNotes}
        </div>
      )}

      {feedback.message && (
        <div className={`alert alert-${feedback.type} mb-4`}>{feedback.message}</div>
      )}

      <div className="hs-card p-0 overflow-hidden mb-4">
        <CompanyCover
          company={{ ...company, name: form.name || company?.name, coverImage: form.coverImage || company?.coverImage }}
          aspect="wide"
        />
        <div className="p-4 d-flex flex-wrap align-items-center gap-3">
          <CompanyLogo
            company={company}
            name={form.name || company?.name || 'Company'}
            size="lg"
          />
          <div>
            <h4 className="mb-1">{form.name || 'Your Employer Brand'}</h4>
            <div className="small hs-text-muted">
              {form.industry || 'Industry'} • {form.location || 'Location'} • {form.size} employees
            </div>
          </div>
        </div>
      </div>

      <div className="hs-card">
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Company Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Industry</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. Technology, Design & SaaS"
                value={form.industry}
                onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Headquarters Location</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="Bengaluru, India"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Company Size</label>
              <select
                className="form-select"
                value={form.size}
                onChange={(e) => setForm((p) => ({ ...p, size: e.target.value }))}
              >
                {['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} employees
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Founded Year</label>
              <input
                type="number"
                className="form-control"
                placeholder="2020"
                value={form.foundedYear}
                onChange={(e) => setForm((p) => ({ ...p, foundedYear: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Website</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://www.company.com"
                value={form.website}
                onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Official Careers URL</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://www.company.com/careers"
                value={form.careersUrl}
                onChange={(e) => setForm((p) => ({ ...p, careersUrl: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Cover Image URL (Optional)</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://..."
                value={form.coverImage}
                onChange={(e) => setForm((p) => ({ ...p, coverImage: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Company Logo (PNG/JPG/WEBP)</label>
              <div className="d-flex align-items-center gap-3">
                <CompanyLogo
                  company={company}
                  name={form.name || company?.name}
                  size="md"
                />
                <label className="hs-btn-outline hs-btn-sm mb-0" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {logoFile ? logoFile.name : 'Choose Logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="d-none"
                    onChange={(e) => setLogoFile(e.target.files[0] || null)}
                  />
                </label>
              </div>
            </div>
            <div className="col-12">
              <label className="form-label">Company Description</label>
              <textarea
                rows={4}
                className="form-control"
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div className="mt-4 d-flex justify-content-end">
            <button type="submit" className="hs-btn-primary" disabled={saving}>
              <Building2 size={16} />
              {saving ? 'Saving...' : company ? 'Update Company Profile' : 'Register Company'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CompanyManagementPage;
