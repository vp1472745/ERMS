import api from './api';

export const userService = {
  getAllMembers: () => api.get('/users').then((res) => res.data),
  getMemberById: (id) => api.get(`/users/${id}`).then((res) => res.data),
  createMember: (data) => api.post('/users', data).then((res) => res.data),
  updateMember: (id, data) => api.put(`/users/${id}`, data).then((res) => res.data),
  toggleMemberStatus: (id) => api.patch(`/users/${id}/toggle-status`).then((res) => res.data),
};

