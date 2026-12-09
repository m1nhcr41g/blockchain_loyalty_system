import axiosClient from './axiosClient';

const rewardApi = {
  // Public
  getPublicAll: (params) => axiosClient.get('/rewards', { params }),
  getPublicById: (id) => axiosClient.get(`/rewards/${id}`),

  // Admin
  getAll: (params) => axiosClient.get('/rewards/admin', { params }),
  getById: (id) => axiosClient.get(`/rewards/admin/${id}`),
  create: (formData) =>
    axiosClient.post('/rewards', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, formData) =>
    axiosClient.patch(`/rewards/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, status) =>
    axiosClient.patch(`/rewards/${id}/status`, { status }),
};

export default rewardApi;