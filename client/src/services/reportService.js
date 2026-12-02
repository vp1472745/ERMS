import api from './api';

export const reportService = {
  getDashboardStats: () => api.get('/reports/dashboard').then((res) => res.data),
  getSummary: (params) => api.get('/reports/summary', { params }).then((res) => res.data),
  exportCsv: () =>
    api.get('/reports/export', { responseType: 'blob' }).then((res) => res.data),
};

