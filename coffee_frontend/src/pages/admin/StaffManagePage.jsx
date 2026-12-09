import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Pencil, KeyRound, Ban, CheckCircle } from 'lucide-react';
import userApi from '../../api/userApi';
import './ProductPages.css';

export default function StaffManagePage() {
  const navigate = useNavigate();
  const [staffs, setStaffs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modal đặt lại mật khẩu
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const fetchStaffs = async () => {
    setLoading(true);
    try {
      const res = await userApi.getStaffs();
      const payload = res.data?.data !== undefined ? res.data.data : res.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.items || payload?.staffs || Object.values(payload || {}).find((v) => Array.isArray(v)) || [];
      setStaffs(list);
    } catch (err) {
      console.error('Lỗi tải danh sách nhân viên:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffs();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const handleToggleStatus = async (userId, name, currentActive) => {
    const nextStatus = currentActive ? 'INACTIVE' : 'ACTIVE';
    const actionText = currentActive ? 'khóa tài khoản' : 'mở khóa tài khoản';
    if (!window.confirm(`Bạn có chắc muốn ${actionText} nhân viên "${name}"?`)) return;

    try {
      await userApi.updateStatus(userId, nextStatus);
      fetchStaffs();
    } catch (err) {
      alert(err.response?.data?.message || `Thao tác ${actionText} thất bại!`);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.trim().length < 6) {
      alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
      return;
    }
    setResetLoading(true);
    try {
      await userApi.resetStaffPassword(resetTarget.id, { newPassword: newPassword.trim() });
      alert(`Đặt lại mật khẩu cho nhân viên "${resetTarget.name}" thành công!`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      alert(err.response?.data?.message || 'Đặt lại mật khẩu thất bại!');
    } finally {
      setResetLoading(false);
    }
  };

  const filtered = staffs.filter((s) => {
    const kw = searchTerm.toLowerCase();
    const matchKeyword =
      (s.fullName || '').toLowerCase().includes(kw) ||
      (s.email || '').toLowerCase().includes(kw) ||
      (s.phone || s.phoneNumber || '').toLowerCase().includes(kw);

    const isActive = s.status === 'ACTIVE';
    const currentStatus = isActive ? 'ACTIVE' : 'INACTIVE';
    const matchStatus = statusFilter ? currentStatus === statusFilter : true;
    return matchKeyword && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStaffs = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Quản lý nhân viên</h2>
          <p className="page-subtext">
            Tạo và quản lý tài khoản nhân viên cửa hàng, phân quyền và trạng thái truy cập.
          </p>
        </div>
        <Link to="/admin/staffs/add" className="btn-gold">
          <Plus size={18} /> Thêm nhân viên
        </Link>
      </div>

      <div className="white-card">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '340px' }}
            placeholder="Tìm kiếm nhân viên theo tên, email hoặc SĐT..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="form-control"
            style={{ maxWidth: '180px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="ACTIVE">Hoạt động</option>
            <option value="INACTIVE">Đã khóa</option>
          </select>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Họ và tên</th>
              <th>Email</th>
              <th>Số điện thoại</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách nhân viên...
                </td>
              </tr>
            ) : paginatedStaffs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không tìm thấy tài khoản nhân viên nào.
                </td>
              </tr>
            ) : (
              paginatedStaffs.map((item) => {
                const id = item.userId || item.id;
                const name = item.fullName || 'Nhân viên';
                const active = item.status === 'ACTIVE';

                return (
                  <tr key={id}>
                    <td style={{ fontWeight: 600 }}>{name}</td>
                    <td>{item.email}</td>
                    <td>{item.phone || item.phoneNumber || '—'}</td>
                    <td>
                      <span
                        style={{
                          backgroundColor: '#f3ece2',
                          color: '#5c4333',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      >
                        {item.role || 'STAFF'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                        {active ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => navigate(`/admin/staffs/edit/${id}`)}
                          title="Chỉnh sửa thông tin"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px', color: '#9a6b16', borderColor: '#ead6ad' }}
                          onClick={() => {
                            setResetTarget({ id, name });
                            setNewPassword('');
                          }}
                          title="Đặt lại mật khẩu"
                        >
                          <KeyRound size={15} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{
                            padding: '6px 10px',
                            color: active ? '#b71c1c' : '#2e7d32',
                            borderColor: active ? '#f5c6cb' : '#c8e6c9',
                          }}
                          onClick={() => handleToggleStatus(id, name, active)}
                          title={active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                        >
                          {active ? <Ban size={15} /> : <CheckCircle size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid #f2ece3',
              fontSize: '13px',
              color: '#6e5d54',
            }}
          >
            <div>
              Hiển thị <strong>{startIndex + 1}</strong> -{' '}
              <strong>{Math.min(startIndex + itemsPerPage, filtered.length)}</strong> trên tổng{' '}
              <strong>{filtered.length}</strong> nhân viên
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                className="btn-outline"
                style={{ padding: '6px 12px' }}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                Trước
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                <button
                  key={page}
                  className={currentPage === page ? 'btn-gold' : 'btn-outline'}
                  style={{ padding: '6px 12px' }}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}
              <button
                className="btn-outline"
                style={{ padding: '6px 12px' }}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal đặt lại mật khẩu nhân viên */}
      {resetTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div className="white-card" style={{ width: '100%', maxWidth: '420px', margin: '16px' }}>
            <h3 style={{ marginTop: 0, marginBottom: '6px' }}>Đặt lại mật khẩu nhân viên</h3>
            <p style={{ fontSize: '13.5px', color: '#6e5d54', marginBottom: '16px' }}>
              Đặt mật khẩu mới cho nhân viên <strong>{resetTarget.name}</strong>
            </p>
            <form onSubmit={handleResetPassword}>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                  Mật khẩu mới <span style={{ color: '#b71c1c' }}>*</span>
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setResetTarget(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn-gold" disabled={resetLoading}>
                  {resetLoading ? 'Đang lưu...' : 'Xác nhận đặt lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}