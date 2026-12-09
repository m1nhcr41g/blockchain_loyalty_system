import axiosClient from './axiosClient';

const redemptionApi = {
  getAll: (params) => axiosClient.get('/redemptions', { params }),

  getByCode: (redemptionCode) =>
    axiosClient.get(`/redemptions/code/${encodeURIComponent(redemptionCode)}`),

  confirmDelivery: (redemptionId, data = {}) =>
    axiosClient.patch(`/redemptions/${redemptionId}/deliver`, data),
};

export default redemptionApi;