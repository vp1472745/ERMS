import api from './api';

export const submissionService = {
  getOrCreateDraft: (assignmentId) =>
    api.post('/submissions/draft', { assignmentId }).then((res) => res.data),
  getSubmissions: (params) => api.get('/submissions', { params }).then((res) => res.data),
  getSubmissionById: (id) => api.get(`/submissions/${id}`).then((res) => res.data),
  submitResearch: (id, notes) =>
    api.patch(`/submissions/${id}/submit`, { notes }).then((res) => res.data),
  reviewSubmission: (id, data) =>
    api.patch(`/submissions/${id}/review`, data).then((res) => res.data),
};

