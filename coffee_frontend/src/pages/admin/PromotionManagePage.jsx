import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Pencil, Ban, CheckCircle } from 'lucide-react';
import promotionApi from '../../api/promotionApi';
import './ProductPages.css';

export default function PromotionManagePage() {
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchPromotions = async () => {
    setLoading(true);
    try {
      const res = await promotionApi.getAll({ limit: 100 });
      const payload = res.data?.data !== undefined ? res.data.data : res.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.items || Object.values(payload || {}).find((v) => Array.isArray(v)) || [];
      setPromotions(list);
    } catch (err) {
      console.error('Lỗi tải danh sách khuyến mãi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromotions();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const handleToggleStatus = async (item) => {
    const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionText = nextStatus === 'INACTIVE' ? 'ngừng áp dụng' : 'kích hoạt lại';
    if (!window.confirm(`Bạn có chắc muốn ${actionText} khuyến mãi "${item.promotionName}"?`)) return;

    try {
      await promotionApi.updateStatus(item.promotionId, nextStatus);
      fetchPromotions();
    } catch (err) {
      alert(err.response?.data?.message || 'Cập nhật trạng thái thất bại!');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const filtered = promotions.filter((item) => {
    const matchName = (item.promotionName || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter ? item.status === statusFilter : true;
    return matchName && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Promotions Management</h2>
          <p className="page-subtext">Manage bonus point campaigns and product promotions.</p>
        </div>
        <Link to="/admin/promotions/add" className="btn-gold">
          <Plus size={18} /> Add New Promotion
        </Link>
      </div>

      <div className="white-card">
        {/* Thanh tìm kiếm & lọc trạng thái */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '320px' }}
            placeholder="Search promotion by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="form-control"
            style={{ maxWidth: '180px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Promotion Name</th>
              <th>Applied Product</th>
              <th>Bonus Points</th>
              <th>Duration</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Loading promotions...
                </td>
              </tr>
            ) : paginatedItems.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  No promotions found.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
                const active = item.status === 'ACTIVE';
                return (
                  <tr key={item.promotionId}>
                    <td style={{ fontWeight: 600 }}>{item.promotionName}</td>
                    <td>{item.productName || item.productId}</td>
                    <td>
                      <span
                        style={{
                          backgroundColor: '#faf3e3',
                          color: '#8c5a32',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '13px',
                        }}
                      >
                        +{item.bonusPoint} pts
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: '#4a3f3a' }}>
                      {formatDate(item.startDate)} → {formatDate(item.endDate)}
                    </td>
                    <td>
                      <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                        {active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => navigate(`/admin/promotions/edit/${item.promotionId}`)}
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{
                            padding: '6px 10px',
                            color: active ? '#b71c1c' : '#1b5e20',
                            borderColor: active ? '#f5c6cb' : '#c3e6cb',
                          }}
                          onClick={() => handleToggleStatus(item)}
                          title={active ? 'Deactivate' : 'Activate'}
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

        {/* Thanh phân trang */}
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
              <strong>{filtered.length}</strong> khuyến mãi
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
    </div>
  );
}