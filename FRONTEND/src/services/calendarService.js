import api from './api';

export const calendarService = {
  getGoogleStatus: () => api.get('/calendar/google/status').then((r) => r.data),
  getGoogleAuthUrl: (returnTo = '/recruiter/interviews') =>
    api
      .get('/calendar/google/auth-url', { params: { returnTo } })
      .then((r) => r.data),
  disconnectGoogle: () => api.delete('/calendar/google/disconnect').then((r) => r.data),
};
