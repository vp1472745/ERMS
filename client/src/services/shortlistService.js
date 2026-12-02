import api from './api';

export const shortlistService = {
  getShortlist: () => api.get('/shortlists').then((res) => res.data),
  addToShortlist: (data) => api.post('/shortlists', data).then((res) => res.data),
  updateItem: (id, data) => api.put(`/shortlists/${id}`, data).then((res) => res.data),
  removeItem: (id) => api.delete(`/shortlists/${id}`).then((res) => res.data),
};

