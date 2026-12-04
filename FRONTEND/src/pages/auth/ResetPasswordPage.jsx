import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { validateStrongPassword } from '../../utils/validators';

export const ResetPasswordPage = () => {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = (paramToken || searchParams.get('token') || '').trim();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Invalid or missing reset link. Please request a new password reset.');
      return;
    }

    const passwordErr = validateStrongPassword(password);
    if (passwordErr) {
      setError(passwordErr);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({ token, password });
      setMessage(res.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      kicker="ACCOUNT SECURITY"
      headline="Choose a fresh, strong password."
      description="Set a strong password with at least 8 characters including uppercase, lowercase, number, and special character."
      highlights={[
        'Salted bcrypt encryption stored securely in MongoDB',
        'Immediate validity upon confirmation',
        'Role-based dashboards restored right after sign-in',
      ]}
    >
      <div className="mb-4">
        <span className="hs-kicker mb-2">RESET PASSWORD</span>
        <h2 className="mb-1">Set a New Password</h2>
        <p className="small hs-text-muted mb-0">
          Choose a fresh, strong password for your HireSphere account.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger small mb-3" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="alert alert-success small mb-3">
          {message}{' '}
          <Link to="/login" className="fw-bold">
            Sign In Now →
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="reset-password" className="form-label">
            New Password
          </label>
          <div className="hs-input-with-toggle">
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              required
              autoComplete="new-password"
              placeholder="8+ chars, Aa1!"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="hs-password-toggle-btn"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <div className="form-text">
            Min 8 chars with uppercase, lowercase, number &amp; special character.
          </div>
        </div>
        <div className="mb-4">
          <label htmlFor="reset-confirm" className="form-label">
            Confirm New Password
          </label>
          <div className="hs-input-with-toggle">
            <input
              id="reset-confirm"
              type={showConfirm ? 'text' : 'password'}
              className="form-control"
              required
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <button
              type="button"
              className="hs-password-toggle-btn"
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              onClick={() => setShowConfirm((prev) => !prev)}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <button type="submit" className="hs-btn-primary w-100" disabled={loading}>
          <ShieldCheck size={17} />
          {loading ? 'Updating...' : 'Reset Password'}
        </button>
      </form>

      <div className="text-center mt-4 small">
        <Link to="/login" className="d-inline-flex align-items-center gap-1 fw-semibold">
          <ArrowLeft size={14} /> Back to Login
        </Link>
      </div>
    </AuthSplitShell>
  );
};

export default ResetPasswordPage;
