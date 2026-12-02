import api from './api';

export const assignmentService = {
  getAssignments: (params) => api.get('/assignments', { params }).then((res) => res.data),
  getAssignmentById: (id) => api.get(`/assignments/${id}`).then((res) => res.data),
  createAssignment: (data) => api.post('/assignments', data).then((res) => res.data),
  updateAssignment: (id, data) => api.put(`/assignments/${id}`, data).then((res) => res.data),
  updateStatus: (id, status) =>
    api.patch(`/assignments/${id}/status`, { status }).then((res) => res.data),
};

