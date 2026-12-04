import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, Camera, Save, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import DashboardPageHeader from '../components/DashboardPageHeader';
import ConfirmModal from '../components/ConfirmModal';
import { authService } from '../services/authService';
import { getErrorMessage, resolveAssetUrl } from '../services/api';
import { logout, setUserState } from '../redux/authSlice';
import { getRoleHomePath } from '../utils/formatters';
import { validateFullName, validatePhone } from '../utils/validators';

export const AccountSettingsPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const canDeactivate = user?.role === 'candidate' || user?.role === 'recruiter';

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const nameErr = validateFullName(name);
    if (nameErr) {
      setFeedback({ type: 'danger', message: nameErr });
      return;
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setFeedback({ type: 'danger', message: phoneErr });
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('phone', phone.trim());
      const res = await authService.updateAccount(fd);
      if (res.data?.user) {
        dispatch(setUserState(res.data.user));
      }
      setFeedback({ type: 'success', message: 'Account settings updated.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await authService.updateAccount(fd);
      if (res.data?.user) {
        dispatch(setUserState(res.data.user));
      }
      setFeedback({ type: 'success', message: 'Avatar updated.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    }
  };

  const handleDeactivate = async () => {
    if (!canDeactivate) return;
    setDeactivating(true);
    try {
      await authService.deactivateAccount();
      setConfirmDeactivate(false);
      dispatch(logout());
    } catch (err) {
      setConfirmDeactivate(false);
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: getRoleHomePath(user?.role) },
          { label: 'Account Settings' },
        ]}
        title="Account Settings"
        subtitle="Manage your account identity, contact details, and workspace status."
      />

      {feedback.message && (
        <div className={`alert alert-${feedback.type} mb-4`} role="alert">
          {feedback.message}
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="hs-card">
            <h5 className="mb-3">Profile Identity</h5>

            <div className="d-flex align-items-center gap-3 pb-3 mb-4 border-bottom">
              {user?.avatar ? (
                <img
                  src={resolveAssetUrl(user.avatar)}
                  alt={user.name}
                  className="rounded-circle border"
                  style={{ width: '64px', height: '64px', objectFit: 'cover' }}
                />
              ) : (
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold fs-4"
                  style={{ width: '64px', height: '64px', backgroundColor: 'var(--hs-apricot)' }}
                >
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <label className="hs-btn-outline hs-btn-sm mb-1" style={{ cursor: 'pointer' }}>
                  <Camera size={14} /> Update Photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="d-none"
                    onChange={handleAvatarUpload}
                  />
                </label>
                <div className="small hs-text-muted">PNG, JPG or WEBP up to 3MB.</div>
              </div>
            </div>

            <form onSubmit={handleSave}>
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email Address</label>
                  <input type="email" className="form-control" disabled value={user?.email || ''} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="10-digit or +91..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Role</label>
                  <input
                    type="text"
                    className="form-control text-capitalize"
                    disabled
                    value={user?.role || ''}
                  />
                </div>
              </div>

              <button type="submit" className="hs-btn-primary" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Account Details'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
          {canDeactivate ? (
            <div className="hs-card border-danger-subtle">
              <div className="d-flex align-items-center gap-2 mb-2 text-danger">
                <AlertTriangle size={18} />
                <h5 className="mb-0 text-danger">Deactivate Account</h5>
              </div>
              <p className="small hs-text-muted mb-3">
                {user?.role === 'recruiter'
                  ? 'Deactivating your recruiter account signs you out and closes all active job postings until you reactivate your account.'
                  : 'Deactivating your candidate account signs you out and hides your applications and interview records from employers until you reactivate on Sign In.'}
              </p>
              <button
                type="button"
                className="hs-btn-outline-danger w-100"
                disabled={deactivating}
                onClick={() => setConfirmDeactivate(true)}
              >
                Deactivate Account
              </button>
            </div>
          ) : (
            <div className="hs-card">
              <div className="d-flex align-items-center gap-2 mb-2">
                <ShieldCheck size={18} className="hs-text-accent" />
                <h5 className="mb-0">Protected Administrator Account</h5>
              </div>
              <p className="small hs-text-muted mb-0">
                Administrator accounts are protected from self-deactivation to preserve platform
                governance.
              </p>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmDeactivate}
        title="Deactivate Your Account?"
        message="You will be signed out immediately. You can reactivate your account directly from the Sign In page at any time."
        confirmLabel={deactivating ? 'Deactivating...' : 'Deactivate Account'}
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(false)}
      />
    </DashboardLayout>
  );
};

export default AccountSettingsPage;
