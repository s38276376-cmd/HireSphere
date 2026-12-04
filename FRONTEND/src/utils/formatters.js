export const formatDate = (dateValue, options = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', options);
};

export const formatShortDate = (dateValue) =>
  formatDate(dateValue, { month: 'short', day: 'numeric' });

export const getCompanyColor = (name = '') => {
  const palette = ['#F7882F', '#F7C331', '#5D8BF4', '#3D4B5D', '#228B5B', '#8E6C88'];
  const code = name ? name.charCodeAt(0) : 0;
  return palette[code % palette.length];
};

export const getRoleHomePath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'recruiter') return '/recruiter/dashboard';
  return '/candidate/dashboard';
};
