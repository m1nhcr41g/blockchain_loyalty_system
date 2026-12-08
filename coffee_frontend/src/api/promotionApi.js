import axiosClient from './axiosClient';

const promotionApi = {
  // Public
  getPublicAll: (params) => axiosClient.get('/promotions', { params }),
  getTypes: () => axiosClient.get('/promotions/types'),

  // Admin
  getAll: (params) => axiosClient.get('/promotions/admin', { params }),
  getById: (id) => axiosClient.get(`/promotions/admin/${id}`),
  create: (data) => axiosClient.post('/promotions', data),
  update: (id, data) => axiosClient.patch(`/promotions/${id}`, data),
  updateStatus: (id, status) => axiosClient.patch(`/promotions/${id}/status`, { status }),
};

export default promotionApi;