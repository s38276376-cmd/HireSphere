import api from './api';

export const profileService = {
  getMyProfile: () => api.get('/profiles/me').then((r) => r.data),
  updateMyProfile: (payload) => api.put('/profiles/me', payload).then((r) => r.data),
  uploadAvatar: (formData) => api.post('/profiles/me/avatar', formData).then((r) => r.data),
  uploadResume: (formData) => api.post('/profiles/me/resume', formData).then((r) => r.data),
  parseResume: (formData) => api.post('/profiles/me/parse-resume', formData || {}).then((r) => r.data),
  confirmParsedProfile: (payload) =>
    api.post('/profiles/me/confirm-parsed', payload).then((r) => r.data),
  getCandidateById: (userId) => api.get(`/profiles/${userId}`).then((r) => r.data),
};
