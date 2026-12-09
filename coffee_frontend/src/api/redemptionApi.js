import axiosClient from './axiosClient';

const redemptionApi = {
  createRedemption: (data) => axiosClient.post('/redemptions', data),
  getMyRedemptions: () => axiosClient.get('/redemptions'),
};

export default redemptionApi;