import axiosClient from './axiosClient';

const invoiceApi = {
  getAll: (params) => axiosClient.get('/invoices', { params }),

  getById: (invoiceId) => axiosClient.get(`/invoices/${invoiceId}`),

  create: (data) => axiosClient.post('/invoices', data),

  confirmPayment: (invoiceId, data = {}) =>
    axiosClient.post(`/invoices/${invoiceId}/pay`, data),

  cancel: (invoiceId) => axiosClient.patch(`/invoices/${invoiceId}/cancel`),

  lookupCustomerByPhone: (phone) =>
    axiosClient.get('/invoices/customer-lookup', {
      params: { phone: phone.trim() },
    }),
};

export default invoiceApi;