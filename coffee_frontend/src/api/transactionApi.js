import axiosClient from './axiosClient';

export const transactionApi = {
  getTransactions: (params) => axiosClient.get('/transactions', { params }),
  getAll: (params) => axiosClient.get('/transactions', { params }),
  getById: (id) => axiosClient.get(`/transactions/${id}`),
  getByHash: (txHash) => axiosClient.get(`/transactions/hash/${txHash}`),
  retry: (id) => axiosClient.post(`/transactions/${id}/retry`),
};

export default transactionApi;