import axiosClient from './axiosClient';

const customerApi = {
  getProfile: () => axiosClient.get('/customers/profile'),
  updateProfile: (data) => axiosClient.patch('/customers/profile', data),
  linkWallet: (data) => axiosClient.patch('/customers/wallet', data),
  changePassword: (data) => axiosClient.patch('/customers/change-password', data),
};

export default customerApi;