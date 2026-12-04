import api from './api';

export const jobService = {
  listJobs: (params) => api.get('/jobs', { params }).then((r) => r.data),
  getRecommended: () => api.get('/jobs/recommended').then((r) => r.data),
  getRecruiterJobs: (params) => api.get('/jobs/recruiter/my', { params }).then((r) => r.data),
  getJobById: (id) => api.get(`/jobs/${id}`).then((r) => r.data),
  createJob: (payload) => api.post('/jobs', payload).then((r) => r.data),
  updateJob: (id, payload) => api.put(`/jobs/${id}`, payload).then((r) => r.data),
  closeJob: (id) => api.patch(`/jobs/${id}/close`).then((r) => r.data),
  deleteJob: (id) => api.delete(`/jobs/${id}`).then((r) => r.data),

  getSavedJobs: () => api.get('/saved-jobs').then((r) => r.data),
  saveJob: (jobId) => api.post('/saved-jobs', { jobId }).then((r) => r.data),
  removeSavedJob: (jobId) => api.delete(`/saved-jobs/${jobId}`).then((r) => r.data),
};
