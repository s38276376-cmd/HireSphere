import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, Building2, Eye, EyeOff, Info, UserPlus } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import { clearAuthError, registerUser } from '../../redux/authSlice';
import { getRoleHomePath } from '../../utils/formatters';
import {
  getExpectedDomainHint,
  validateFullName,
  validatePhone,
  validateRecruiterWorkEmail,
  validateStrongPassword,
} from '../../utils/validators';

export const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, error } = useSelector((state) => state.auth);

  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'candidate';

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: initialRole,
    companyName: '',
    companySize: '51-200',
    companyLocation: '',
    companyIndustry: '',
    companyWebsite: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(getRoleHomePath(user.role), { replace: true });
    }
    return () => {
      dispatch(clearAuthError());
    };
  }, [user, navigate, dispatch]);

  const isRecruiter = form.role === 'recruiter';
  const emailMismatchWarning = isRecruiter
    ? validateRecruiterWorkEmail(form.email, form.companyName)
    : '';
  const expectedDomainHint = isRecruiter ? getExpectedDomainHint(form.companyName) : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const nameErr = validateFullName(form.name);
    if (nameErr) {
      setValidationError(nameErr);
      return;
    }

    const phoneErr = validatePhone(form.phone);
    if (phoneErr) {
      setValidationError(phoneErr);
      return;
    }

    const passwordErr = validateStrongPassword(form.password);
    if (passwordErr) {
      setValidationError(passwordErr);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    if (isRecruiter) {
      if (!form.companyName.trim() || !form.companyLocation.trim()) {
        setValidationError('Company name and company location are required for recruiters.');
        return;
      }
      const domainErr = validateRecruiterWorkEmail(form.email, form.companyName);
      if (domainErr) {
        setValidationError(domainErr);
        return;
      }
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      password: form.password,
      role: form.role,
      ...(isRecruiter
        ? {
            companyName: form.companyName.trim(),
            companySize: form.companySize,
            companyLocation: form.companyLocation.trim(),
            companyIndustry: form.companyIndustry.trim(),
            companyWebsite: form.companyWebsite.trim(),
          }
        : {}),
    };

    const res = await dispatch(registerUser(payload));

    if (registerUser.fulfilled.match(res)) {
      navigate(getRoleHomePath(res.payload.user.role), { replace: true });
    }
  };

  return (
    <AuthSplitShell
      asymmetric
      kicker={isRecruiter ? 'FOR EMPLOYERS' : 'FOR CANDIDATES'}
      headline={
        isRecruiter
          ? 'Build verified hiring pipelines backed by structured scorecards.'
          : 'Turn your resume into skill-matched opportunities with full clarity.'
      }
      description={
        isRecruiter
          ? 'Register your verified company workspace, publish openings, run 3-stage sequential evaluations, and issue INR offers.'
          : 'Create your candidate workspace to upload a PDF resume, inspect match breakdowns, and track every stage in real time.'
      }
      highlights={
        isRecruiter
          ? [
              'Corporate work email domain validation & admin verification',
              'Sequential 3-stage Aptitude → Technical → HR interviews',
              'Automated INR PDF offer letter generation & real-time alerts',
            ]
          : [
              'PDF resume parsing & structured profile autofill (max 2 MB)',
              'Skill match scorecards on open roles',
              'Live status stepper & .ICS calendar exports for interviews',
            ]
      }
    >
      <div className="mb-3 pb-1">
        <span className="hs-kicker mb-2">GET STARTED</span>
        <h2 className="mb-1">Create Your HireSphere Account</h2>
        <p className="small hs-text-muted mb-0">
          Choose whether you are looking for roles or hiring talent.
        </p>
      </div>

      {(validationError || error) && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          {validationError || error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <div className="hs-register-section-label">Account Type</div>
          <div className="row g-2">
            <div className="col-12 col-sm-6">
              <button
                type="button"
                className={`hs-role-switch-btn w-100 ${
                  form.role === 'candidate' ? 'is-active' : ''
                }`}
                onClick={() => {
                  setValidationError('');
                  setForm((p) => ({ ...p, role: 'candidate' }));
                }}
              >
                <Briefcase size={16} />
                <span>Candidate / Seeker</span>
              </button>
            </div>
            <div className="col-12 col-sm-6">
              <button
                type="button"
                className={`hs-role-switch-btn w-100 ${
                  form.role === 'recruiter' ? 'is-active' : ''
                }`}
                onClick={() => {
                  setValidationError('');
                  setForm((p) => ({ ...p, role: 'recruiter' }));
                }}
              >
                <Building2 size={16} />
                <span>Recruiter / Employer</span>
              </button>
            </div>
          </div>
        </div>

        <div className="hs-register-section">
          <div className="hs-register-section-label">Personal Information</div>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="register-name" className="form-label">
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                className="form-control"
                required
                autoComplete="name"
                placeholder="Simran Tiwana"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="register-phone" className="form-label">
                Phone Number (Optional)
              </label>
              <input
                id="register-phone"
                type="tel"
                className="form-control"
                autoComplete="tel"
                placeholder="10 digits or +919876543210"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>
        </div>

        {isRecruiter && (
          <div className="hs-register-company-section">
            <div className="hs-register-section-label">
              <Building2 size={14} className="hs-text-accent" />
              <span>Company Information</span>
            </div>
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label htmlFor="register-company-name" className="form-label">
                  Company Name
                </label>
                <input
                  id="register-company-name"
                  type="text"
                  className="form-control"
                  required={isRecruiter}
                  placeholder="e.g. Acme Technologies Pvt Ltd"
                  value={form.companyName}
                  onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
                />
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="register-company-size" className="form-label">
                  Company Size
                </label>
                <select
                  id="register-company-size"
                  className="form-select"
                  value={form.companySize}
                  onChange={(e) => setForm((p) => ({ ...p, companySize: e.target.value }))}
                >
                  {['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} employees
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="register-company-location" className="form-label">
                  Company Location
                </label>
                <input
                  id="register-company-location"
                  type="text"
                  className="form-control"
                  required={isRecruiter}
                  placeholder="e.g. Bengaluru, India"
                  value={form.companyLocation}
                  onChange={(e) => setForm((p) => ({ ...p, companyLocation: e.target.value }))}
                />
              </div>
              <div className="col-12 col-md-6">
                <label htmlFor="register-company-industry" className="form-label">
                  Industry (Optional)
                </label>
                <input
                  id="register-company-industry"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Enterprise SaaS"
                  value={form.companyIndustry}
                  onChange={(e) => setForm((p) => ({ ...p, companyIndustry: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label htmlFor="register-company-website" className="form-label">
                  Website (Optional)
                </label>
                <input
                  id="register-company-website"
                  type="url"
                  className="form-control"
                  placeholder="https://www.company.com"
                  value={form.companyWebsite}
                  onChange={(e) => setForm((p) => ({ ...p, companyWebsite: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        <div className={isRecruiter ? '' : 'hs-register-section'}>
          <div className="hs-register-section-label">Login Credentials</div>
          <div className="mb-3">
            <label htmlFor="register-email" className="form-label">
              {isRecruiter ? 'Work Email Address' : 'Email Address'}
            </label>
            <input
              id="register-email"
              type="email"
              className={`form-control ${emailMismatchWarning ? 'is-invalid' : ''}`}
              required
              autoComplete="email"
              placeholder={isRecruiter ? 'you@yourcompany.com' : 'you@example.com'}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
            {isRecruiter && (
              <div className="mt-1 small">
                {emailMismatchWarning ? (
                  <div className="text-danger fw-semibold">{emailMismatchWarning}</div>
                ) : (
                  <div className="hs-text-muted d-flex align-items-center gap-1">
                    <Info size={13} className="flex-shrink-0" />
                    <span>{expectedDomainHint}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="row g-3 mb-4">
          <div className="col-12 col-md-6">
            <label htmlFor="register-password" className="form-label">
              Password
            </label>
            <div className="hs-input-with-toggle">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                required
                autoComplete="new-password"
                placeholder="8+ chars, Aa1!"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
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
          <div className="col-12 col-md-6">
            <label htmlFor="register-confirm" className="form-label">
              Confirm Password
            </label>
            <div className="hs-input-with-toggle">
              <input
                id="register-confirm"
                type={showConfirm ? 'text' : 'password'}
                className="form-control"
                required
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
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
        </div>
        </div>

        <button type="submit" className="hs-btn-primary w-100" disabled={loading}>
          <UserPlus size={17} />
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <div className="text-center mt-4 small">
        Already have an account?{' '}
        <Link to="/login" className="fw-bold">
          Sign In
        </Link>
      </div>
    </AuthSplitShell>
  );
};

export default RegisterPage;
