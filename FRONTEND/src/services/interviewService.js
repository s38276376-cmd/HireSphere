import api from './api';

export const interviewService = {
  schedule: (payload) => api.post('/interviews', payload).then((r) => r.data),
  getMyInterviews: () => api.get('/interviews/my').then((r) => r.data),
  getApplicationInterviews: (applicationId) =>
    api.get(`/interviews/application/${applicationId}`).then((r) => r.data),
  reschedule: (id, payload) => api.patch(`/interviews/${id}/reschedule`, payload).then((r) => r.data),
  regenerateMeet: (id) =>
    api.post(`/interviews/${id}/regenerate-meet`).then((r) => r.data),
  cancel: (id, reason) => api.patch(`/interviews/${id}/cancel`, { reason }).then((r) => r.data),
  downloadIcsBlob: (id) =>
    api.get(`/interviews/${id}/ics`, { responseType: 'blob' }).then((r) => r.data),
};
