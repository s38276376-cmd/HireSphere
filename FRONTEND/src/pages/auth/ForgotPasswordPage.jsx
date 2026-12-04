import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await authService.forgotPassword(email);
      if (res.resetToken) {
        navigate(`/reset-password/${res.resetToken}`);
        return;
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      kicker="SECURE RECOVERY"
      headline="Recover access to your HireSphere account."
      description="Enter your registered email address to verify your account and proceed directly to password reset."
      highlights={[
        'Instant single-use reset token verification',
        'Preserves all saved applications, profiles, and interview records',
        'Protected by strong password policy & bcrypt encryption',
      ]}
    >
      <div className="mb-4">
        <span className="hs-kicker mb-2">ACCOUNT RECOVERY</span>
        <h2 className="mb-1">Forgot Password</h2>
        <p className="small hs-text-muted mb-0">
          Enter your registered email address to continue to reset your password.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger small mb-3" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="forgot-email" className="form-label">
            Email Address
          </label>
          <input
            id="forgot-email"
            type="email"
            className="form-control"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button type="submit" className="hs-btn-primary w-100" disabled={loading}>
          <KeyRound size={16} />
          {loading ? 'Verifying...' : 'Continue to Reset Password'}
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

export default ForgotPasswordPage;
