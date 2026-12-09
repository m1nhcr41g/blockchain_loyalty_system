import { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle,
  Wallet,
  Eye,
  X,
  Copy,
  Check,
  Mail,
  Phone,
  Calendar,
  Coins,
  User,
} from 'lucide-react';
import userApi from '../../api/userApi';
import './ProductPages.css';

export default function CustomerManagePage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // State cho Modal xem chi tiết khách hàng
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await userApi.getAll({ role: 'CUSTOMER', page: 1, limit: 100 });
      const payload = res.data?.data !== undefined ? res.data.data : res.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.items || payload?.users || Object.values(payload || {}).find((v) => Array.isArray(v)) || [];

      const onlyCustomers = list.filter(
        (u) => !u.role || u.role.toUpperCase() === 'CUSTOMER'
      );
      setCustomers(onlyCustomers);
    } catch (err) {
      console.error('Lỗi tải danh sách khách hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const handleViewDetail = async (basicItem) => {
    const id = basicItem.userId || basicItem.id;
    setSelectedCustomer(basicItem);
    setCopiedWallet(false);
    setDetailLoading(true);
    try {
      const res = await userApi.getById(id);
      const detail = res.data?.data || res.data;
      if (detail) {
        setSelectedCustomer((prev) => ({ ...prev, ...detail }));
      }
    } catch (err) {
      console.error('Lỗi tải chi tiết khách hàng:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (userId, name, currentActive) => {
    const nextStatus = currentActive ? 'INACTIVE' : 'ACTIVE';
    const actionText = currentActive ? 'khóa tài khoản' : 'mở khóa tài khoản';
    if (!window.confirm(`Bạn có chắc muốn ${actionText} khách hàng "${name}"?`)) return;

    try {
      await userApi.updateStatus(userId, nextStatus);
      fetchCustomers();
      if (selectedCustomer && (selectedCustomer.userId || selectedCustomer.id) === userId) {
        setSelectedCustomer((prev) => ({ ...prev, status: nextStatus }));
      }
    } catch (err) {
      alert(err.response?.data?.message || `Thao tác ${actionText} thất bại!`);
    }
  };

  const handleCopyWallet = (addr) => {
    if (!addr) return;
    navigator.clipboard.writeText(addr);
    setCopiedWallet(true);
    setTimeout(() => setCopiedWallet(false), 2000);
  };

  const formatWallet = (addr) => {
    if (!addr) return null;
    if (addr.length <= 14) return addr;
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filtered = customers.filter((c) => {
    const kw = searchTerm.toLowerCase();
    const matchKeyword =
      (c.fullName || '').toLowerCase().includes(kw) ||
      (c.email || '').toLowerCase().includes(kw) ||
      (c.phone || c.phoneNumber || '').toLowerCase().includes(kw);

    const isActive = c.status === 'ACTIVE';
    const currentStatus = isActive ? 'ACTIVE' : 'INACTIVE';
    const matchStatus = statusFilter ? currentStatus === statusFilter : true;
    return matchKeyword && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCustomers = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Quản lý khách hàng</h2>
          <p className="page-subtext">
            Quản lý thành viên đăng ký, số dư điểm thưởng, ví Blockchain liên kết và trạng thái tài khoản.
          </p>
        </div>
      </div>

      <div className="white-card">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '340px' }}
            placeholder="Tìm kiếm theo tên, email hoặc số điện thoại..."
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
              <th>Khách hàng</th>
              <th>Số điện thoại</th>
              <th>Số dư điểm</th>
              <th>Ví Blockchain</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách khách hàng...
                </td>
              </tr>
            ) : paginatedCustomers.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không tìm thấy khách hàng nào.
                </td>
              </tr>
            ) : (
              paginatedCustomers.map((item) => {
                const id = item.userId || item.id;
                const name = item.fullName || 'Khách hàng';
                const active = item.status === 'ACTIVE';
                const points = item.pointBalance ?? item.points ?? item.totalPoints ?? 0;

                return (
                  <tr key={id}>
                    <td>
                      <div
                        onClick={() => handleViewDetail(item)}
                        style={{
                          fontWeight: 600,
                          cursor: 'pointer',
                          color: '#3b281e',
                        }}
                        title="Bấm để xem chi tiết khách hàng"
                      >
                        {name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#8c7a6b' }}>{item.email}</div>
                    </td>
                    <td>{item.phone || item.phoneNumber || '—'}</td>
                    <td>
                      <span
                        style={{
                          backgroundColor: '#fdf3dc',
                          color: '#9a6b16',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '13px',
                        }}
                      >
                        {Number(points).toLocaleString('vi-VN')} điểm
                      </span>
                    </td>
                    <td>
                      {item.walletAddress ? (
                        <span
                          title={item.walletAddress}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontFamily: 'monospace',
                            fontSize: '12.5px',
                            backgroundColor: '#f5f0e8',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            color: '#4a3b32',
                          }}
                        >
                          <Wallet size={13} /> {formatWallet(item.walletAddress)}
                        </span>
                      ) : (
                        <span style={{ fontSize: '12.5px', color: '#a39589' }}>Chưa liên kết</span>
                      )}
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
                          onClick={() => handleViewDetail(item)}
                          title="Xem thông tin chi tiết"
                        >
                          <Eye size={15} />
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
              <strong>{filtered.length}</strong> khách hàng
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

      {/* Modal xem chi tiết khách hàng */}
      {selectedCustomer && (
        <div
          onClick={() => setSelectedCustomer(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            className="white-card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '540px', position: 'relative' }}
          >
            {/* Header Modal */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '14px',
                borderBottom: '1px solid #f2ece3',
                marginBottom: '18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: '#fdf3dc',
                    color: '#9a6b16',
                    fontWeight: 700,
                    fontSize: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {(selectedCustomer.fullName || 'K').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px' }}>
                    {selectedCustomer.fullName || 'Chi tiết khách hàng'}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#8c7a6b', fontFamily: 'monospace' }}>
                    ID: {selectedCustomer.userId || selectedCustomer.id}
                  </span>
                </div>
              </div>

              <button
                className="btn-outline"
                style={{ padding: '6px' }}
                onClick={() => setSelectedCustomer(null)}
                title="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: '28px', color: '#8c7a6b' }}>
                Đang tải thông tin chi tiết...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#faf7f2',
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid #efe7dc',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: '#8c7a6b', marginBottom: '4px' }}>
                      <Coins size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      Điểm thưởng tích lũy
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#9a6b16' }}>
                      {Number(
                        selectedCustomer.pointBalance ??
                          selectedCustomer.points ??
                          selectedCustomer.totalPoints ??
                          0
                      ).toLocaleString('vi-VN')}{' '}
                      điểm
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#faf7f2',
                      padding: '12px',
                      borderRadius: '10px',
                      border: '1px solid #efe7dc',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: '#8c7a6b', marginBottom: '6px' }}>
                      <User size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      Trạng thái tài khoản
                    </div>
                    <span
                      className={`status-pill ${
                        selectedCustomer.status === 'ACTIVE' ? 'active' : 'inactive'
                      }`}
                    >
                      {selectedCustomer.status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    border: '1px solid #efe7dc',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#8c7a6b' }}>
                      <Mail size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Email
                    </span>
                    <span style={{ fontWeight: 500 }}>{selectedCustomer.email || '—'}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#8c7a6b' }}>
                      <Phone size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Số điện thoại
                    </span>
                    <span style={{ fontWeight: 500 }}>
                      {selectedCustomer.phone || selectedCustomer.phoneNumber || '—'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#8c7a6b' }}>
                      <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                      Ngày tham gia
                    </span>
                    <span style={{ fontWeight: 500 }}>
                      {formatDate(selectedCustomer.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Khung địa chỉ ví Blockchain đầy đủ */}
                <div
                  style={{
                    border: '1px solid #efe7dc',
                    borderRadius: '10px',
                    padding: '14px',
                    backgroundColor: '#fcfaf7',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: '#5c4333',
                      marginBottom: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Wallet size={15} /> Địa chỉ ví Blockchain liên kết
                  </div>

                  {selectedCustomer.walletAddress ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        backgroundColor: '#f3ece2',
                        padding: '8px 10px',
                        borderRadius: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '12.5px',
                          wordBreak: 'break-all',
                          color: '#3b281e',
                        }}
                      >
                        {selectedCustomer.walletAddress}
                      </span>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '4px 8px', flexShrink: 0 }}
                        onClick={() => handleCopyWallet(selectedCustomer.walletAddress)}
                        title="Sao chép địa chỉ ví"
                      >
                        {copiedWallet ? <Check size={14} color="#2e7d32" /> : <Copy size={14} />}
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '13px', color: '#8c7a6b' }}>
                      Khách hàng này chưa liên kết địa chỉ ví Blockchain.
                    </div>
                  )}
                </div>

                {/* Footer nút thao tác */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '6px',
                    paddingTop: '14px',
                    borderTop: '1px solid #f2ece3',
                  }}
                >
                  <button
                    type="button"
                    className="btn-outline"
                    style={{
                      color: selectedCustomer.status === 'ACTIVE' ? '#b71c1c' : '#2e7d32',
                      borderColor: selectedCustomer.status === 'ACTIVE' ? '#f5c6cb' : '#c8e6c9',
                    }}
                    onClick={() =>
                      handleToggleStatus(
                        selectedCustomer.userId || selectedCustomer.id,
                        selectedCustomer.fullName,
                        selectedCustomer.status === 'ACTIVE'
                      )
                    }
                  >
                    {selectedCustomer.status === 'ACTIVE' ? (
                      <>
                        <Ban size={15} /> Khóa tài khoản
                      </>
                    ) : (
                      <>
                        <CheckCircle size={15} /> Mở khóa tài khoản
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => setSelectedCustomer(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}