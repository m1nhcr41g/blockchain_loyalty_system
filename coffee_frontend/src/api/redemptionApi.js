import axiosClient from './axiosClient';

const redemptionApi = {
  // Customer: đổi quà & xem lịch sử đổi quà của bản thân
  createRedemption: (data) => axiosClient.post('/redemptions', data),
  getMyRedemptions: () => axiosClient.get('/redemptions'),

  // Staff: quản lý danh sách, tra cứu theo mã & xác nhận giao quà
  getAll: (params) => axiosClient.get('/redemptions', { params }),
  getByCode: (redemptionCode) =>
    axiosClient.get(`/redemptions/code/${encodeURIComponent(redemptionCode)}`),
  confirmDelivery: (redemptionId, data = {}) =>
    axiosClient.patch(`/redemptions/${redemptionId}/deliver`, data),
};

export default redemptionApi;