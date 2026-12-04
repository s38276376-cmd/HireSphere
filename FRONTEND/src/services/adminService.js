import api from './api';

export const adminService = {
  getPublicStats: () => api.get('/public/stats').then((r) => r.data),
  getPlatformAnalytics: () => api.get('/admin/analytics').then((r) => r.data),
  getRecruiterAnalytics: () => api.get('/analytics/recruiter').then((r) => r.data),
  getCandidateStats: () => api.get('/analytics/candidate').then((r) => r.data),
  listUsers: (params) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, status) =>
    api.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  listCompanies: (params) => api.get('/admin/companies', { params }).then((r) => r.data),
  verifyCompany: (id, payload) =>
    api.patch(`/admin/companies/${id}/verify`, payload).then((r) => r.data),
  listJobs: (params) => api.get('/admin/jobs', { params }).then((r) => r.data),
  moderateJob: (id, payload) =>
    api.patch(`/admin/jobs/${id}/moderate`, payload).then((r) => r.data),
  getLogs: (params) => api.get('/admin/logs', { params }).then((r) => r.data),
  listReports: (params) => api.get('/admin/reports', { params }).then((r) => r.data),
  updateReport: (id, payload) => api.patch(`/admin/reports/${id}`, payload).then((r) => r.data),
  createReport: (payload) => api.post('/reports', payload).then((r) => r.data),
};
