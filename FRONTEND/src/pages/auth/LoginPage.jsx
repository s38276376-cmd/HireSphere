import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, EyeOff, LogIn, RefreshCw } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import LoadingSpinner from '../../components/LoadingSpinner';
import { clearAuthError, loginUser, reactivateUser } from '../../redux/authSlice';
import { getRoleHomePath } from '../../utils/formatters';

export const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, reactivating, deactivatedAccount, error } = useSelector(
    (state) => state.auth
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
    return () => {
      dispatch(clearAuthError());
    };
  }, [user, navigate, dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) {
      navigate(getRoleHomePath(res.payload.user.role), { replace: true });
    }
  };

  const handleReactivate = async () => {
    const res = await dispatch(reactivateUser({ email, password }));
    if (reactivateUser.fulfilled.match(res)) {
      navigate(getRoleHomePath(res.payload.user.role), { replace: true });
    }
  };

  return (
    <AuthSplitShell
      kicker="HIRESPHERE WORKSPACE"
      headline="Every interview, application, and hiring decision in one place."
      description="Sign in to track live application stages, evaluate structured 100-point interview rubrics, or manage verified employer pipelines."
      highlights={[
        'Real-time ATS stage updates & skill-match transparency',
        'Structured 3-stage interview scorecards & calendar sync',
        'Admin-verified employer profiles & role moderation',
      ]}
    >
      {reactivating ? (
        <div className="py-5 text-center">
          <LoadingSpinner message="Reactivating your account and loading your workspace..." />
        </div>
      ) : (
        <>
          <div className="mb-4">
            <span className="hs-kicker mb-2">WELCOME BACK</span>
            <h2 className="mb-1">Sign In to HireSphere</h2>
            <p className="small hs-text-muted mb-0">
              Access your candidate, recruiter, or administrator workspace.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger py-2 small mb-3" role="alert">
              <div>{error}</div>
              {deactivatedAccount && (
                <div className="mt-2 pt-2 border-top border-danger-subtle">
                  <button
                    type="button"
                    className="btn btn-link p-0 fw-bold text-danger d-inline-flex align-items-center gap-1"
                    onClick={handleReactivate}
                  >
                    <RefreshCw size={14} /> Click here to reactivate your account
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="login-email" className="form-label">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="mb-2">
              <label htmlFor="login-password" className="form-label">
                Password
              </label>
              <div className="hs-input-with-toggle">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="hs-password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="d-flex justify-content-end mb-4">
              <Link to="/forgot-password" className="small fw-semibold">
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="hs-btn-primary w-100" disabled={loading}>
              <LogIn size={17} />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="text-center mt-4 small">
            New to HireSphere?{' '}
            <Link to="/register" className="fw-bold">
              Create an account
            </Link>
          </div>
        </>
      )}
    </AuthSplitShell>
  );
};

export default LoginPage;
