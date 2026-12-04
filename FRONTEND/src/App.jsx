import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './redux/authSlice';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Public & Auth Pages
import LandingPage from './pages/public/LandingPage';
import JobsPage from './pages/public/JobsPage';
import JobDetailPage from './pages/public/JobDetailPage';
import CompaniesPage from './pages/public/CompaniesPage';
import CompanyProfilePage from './pages/public/CompanyProfilePage';
import ForRecruitersPage from './pages/public/ForRecruitersPage';
import ResourcesPage from './pages/public/ResourcesPage';
import AboutPage from './pages/public/AboutPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Candidate Pages
import CandidateDashboard from './pages/candidate/CandidateDashboard';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';
import SavedJobsPage from './pages/candidate/SavedJobsPage';
import CandidateApplicationsPage from './pages/candidate/CandidateApplicationsPage';
import ApplicationDetailPage from './pages/candidate/ApplicationDetailPage';
import CandidateInterviewsPage from './pages/candidate/CandidateInterviewsPage';
import NotificationsPage from './pages/candidate/NotificationsPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

// Recruiter Pages
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import CompanyManagementPage from './pages/recruiter/CompanyManagementPage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import JobFormPage from './pages/recruiter/JobFormPage';
import CandidatePipelinePage from './pages/recruiter/CandidatePipelinePage';
import RecruiterInterviewsPage from './pages/recruiter/RecruiterInterviewsPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminLogsPage from './pages/admin/AdminLogsPage';

function App() {
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  return (
    <BrowserRouter>
      <SocketProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/companies/featured/:slug" element={<CompanyProfilePage />} />
          <Route path="/companies/:id" element={<CompanyProfilePage />} />
          <Route path="/for-recruiters" element={<ForRecruitersPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/about" element={<AboutPage />} />

          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          {/* Shared Account Route */}
          <Route element={<ProtectedRoute allowedRoles={['candidate', 'recruiter', 'admin']} />}>
            <Route path="/account" element={<AccountSettingsPage />} />
          </Route>

          {/* Candidate Routes */}
          <Route element={<ProtectedRoute allowedRoles={['candidate']} />}>
            <Route path="/candidate" element={<Navigate to="/candidate/dashboard" replace />} />
            <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
            <Route path="/candidate/jobs" element={<JobsPage inDashboard />} />
            <Route path="/candidate/jobs/:id" element={<JobDetailPage inDashboard />} />
            <Route path="/candidate/profile" element={<CandidateProfilePage />} />
            <Route path="/candidate/saved-jobs" element={<SavedJobsPage />} />
            <Route path="/candidate/applications" element={<CandidateApplicationsPage />} />
            <Route path="/candidate/applications/:id" element={<ApplicationDetailPage />} />
            <Route path="/candidate/interviews" element={<CandidateInterviewsPage />} />
            <Route path="/candidate/notifications" element={<NotificationsPage />} />
          </Route>

          {/* Recruiter Routes */}
          <Route element={<ProtectedRoute allowedRoles={['recruiter']} />}>
            <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />
            <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />
            <Route path="/recruiter/company" element={<CompanyManagementPage />} />
            <Route path="/recruiter/jobs" element={<RecruiterJobsPage />} />
            <Route path="/recruiter/jobs/new" element={<JobFormPage />} />
            <Route path="/recruiter/jobs/:id/edit" element={<JobFormPage />} />
            <Route
              path="/recruiter/jobs/:jobId/applicants"
              element={<CandidatePipelinePage />}
            />
            <Route path="/recruiter/pipeline" element={<CandidatePipelinePage />} />
            <Route path="/recruiter/interviews" element={<RecruiterInterviewsPage />} />
            <Route path="/recruiter/notifications" element={<NotificationsPage />} />
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/companies" element={<AdminCompaniesPage />} />
            <Route path="/admin/jobs" element={<AdminJobsPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
            <Route path="/admin/logs" element={<AdminLogsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SocketProvider>
    </BrowserRouter>
  );
}

export default App;
