import api from './api';

export const productService = {
  getProducts: (params) => api.get('/products', { params }).then((res) => res.data),
  addProduct: (formData) =>
    api
      .post('/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data),
  updateProduct: (id, formData) =>
    api
      .put(`/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data),
  deleteProduct: (id) => api.delete(`/products/${id}`).then((res) => res.data),
  reviewProduct: (id, data) =>
    api.patch(`/products/${id}/review`, data).then((res) => res.data),
};

