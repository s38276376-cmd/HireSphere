import api from './api';
export const companyService = {
  listCompanies: (params) => api.get('/companies', { params }).then((r) => r.data),

  getFeaturedCompanies: () =>
    api.get('/companies/featured').then((r) => r.data),

  getFeaturedCompanyBySlug: (slug) =>
    api.get(`/companies/featured/${slug}`).then((r) => r.data),

  getCompanyById: (id) =>
    api.get(`/companies/${id}`).then((r) => r.data),

  getMyCompany: () => api.get('/companies/my').then((r) => r.data),

  registerCompany: (formData) => api.post('/companies', formData).then((r) => r.data),

  updateMyCompany: (formData) => api.put('/companies/my', formData).then((r) => r.data),

  toggleFollow: (id) => api.post(`/companies/${id}/follow`).then((r) => r.data),
};