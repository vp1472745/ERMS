import api from './api';

export const categoryService = {
  getCategories: (activeOnly = false) =>
    api.get(`/categories?activeOnly=${activeOnly}`).then((res) => res.data),
  createCategory: (data) => api.post('/categories', data).then((res) => res.data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data).then((res) => res.data),
};

