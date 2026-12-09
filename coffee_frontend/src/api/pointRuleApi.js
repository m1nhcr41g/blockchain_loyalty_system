import axiosClient from './axiosClient';

const pointRuleApi = {
  getAll: (status) =>
    axiosClient.get('/point-rules', {
      params: status ? { status } : undefined,
    }),

  create: (data) => axiosClient.post('/point-rules', data),

  update: (ruleId, data) => axiosClient.put(`/point-rules/${ruleId}`, data),
};

export default pointRuleApi;