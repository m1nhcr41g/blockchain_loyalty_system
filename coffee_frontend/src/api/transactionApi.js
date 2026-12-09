import axiosClient from './axiosClient';

const transactionApi = {
  getTransactions: (params) => axiosClient.get('/transactions', { params }),
};

export default transactionApi;