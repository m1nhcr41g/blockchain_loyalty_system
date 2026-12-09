import axiosClient from './axiosClient';

const productApi = {
  // Public (dành cho trang Menu khách hàng)
  getPublicAll: (params) => axiosClient.get('/products', { params }),
  getPublicById: (id) => axiosClient.get(`/products/${id}`),

  // Admin (lấy đầy đủ cả ACTIVE & INACTIVE, thêm, sửa, đổi trạng thái)
  getAll: (params) => axiosClient.get('/products/admin', { params }),
  getById: (id) => axiosClient.get(`/products/admin/${id}`),
  create: (formData) =>
    axiosClient.post('/products', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, formData) =>
    axiosClient.patch(`/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, status) =>
    axiosClient.patch(`/products/${id}/status`, { status }),
};

export default productApi;