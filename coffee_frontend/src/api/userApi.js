import axiosClient from './axiosClient';

const userApi = {
  // Quản lý chung (Customers & All Users)
  getAll: (params) => axiosClient.get('/users', { params }),
  getById: (userId) => axiosClient.get(`/users/${userId}`),
  updateStatus: (userId, status) =>
    axiosClient.patch(`/users/${userId}/status`, { status }),

  // Quản lý Nhân viên (Staff)
  getStaffs: () => axiosClient.get('/users/staff'),
  createStaff: (data) => axiosClient.post('/users/staff', data),
  updateStaff: (userId, data) => axiosClient.patch(`/users/staff/${userId}`, data),
  resetStaffPassword: (userId, data) =>
    axiosClient.patch(`/users/staff/${userId}/reset-password`, data),
};

export default userApi;