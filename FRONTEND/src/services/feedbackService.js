import api from './api';

export const feedbackService = {
  submit: (payload) => api.post('/feedback', payload).then((r) => r.data),
  getByInterview: (interviewId) =>
    api.get(`/feedback/interview/${interviewId}`).then((r) => r.data),
  getByApplication: (applicationId) =>
    api.get(`/feedback/application/${applicationId}`).then((r) => r.data),
};
