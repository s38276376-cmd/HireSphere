import api from './api';

export const applicationService = {
  apply: (formData) => api.post('/applications', formData).then((r) => r.data),
  getMyApplications: (params) => api.get('/applications/my', { params }).then((r) => r.data),
  getApplicationById: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  getJobApplications: (jobId, params) =>
    api.get(`/applications/job/${jobId}`, { params }).then((r) => r.data),
  getPipelineApplications: (params) =>
    api.get('/applications/recruiter/pipeline', { params }).then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/applications/${id}/status`, payload).then((r) => r.data),
  withdraw: (id, reason = '') =>
    api.patch(`/applications/${id}/withdraw`, { reason }).then((r) => r.data),
  addNote: (id, note) => api.post(`/applications/${id}/notes`, { note }).then((r) => r.data),
  issueOffer: (id, payload) => api.post(`/applications/${id}/offer`, payload).then((r) => r.data),
  downloadOfferLetterBlob: (id) =>
    api.get(`/applications/${id}/offer-letter`, { responseType: 'blob' }).then((r) => r.data),
};
