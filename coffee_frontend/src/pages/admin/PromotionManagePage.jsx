import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Pencil, Ban, CheckCircle, Coffee } from 'lucide-react';
import promotionApi from '../../api/promotionApi';
import './ProductPages.css';

const API_BASE = 'http://localhost:5000';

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

  const resolveImg = (url) => {
    if (!url) return '';
    return url.startsWith('http') ? url : `${API_BASE}${url}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const filtered = promotions.filter((item) => {
    const matchName =
      (item.promotionName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.productName || '').toLowerCase().includes(searchTerm.toLowerCase());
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
          <h2 className="page-heading">Quản lý khuyến mãi</h2>
          <p className="page-subtext">Quản lý các chương trình cộng điểm thưởng và khuyến mãi sản phẩm.</p>
        </div>
        <Link to="/admin/promotions/add" className="btn-gold">
          <Plus size={18} /> Thêm khuyến mãi
        </Link>
      </div>

      <div className="white-card">
        {/* Thanh tìm kiếm & lọc trạng thái */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '340px' }}
            placeholder="Tìm theo tên khuyến mãi hoặc sản phẩm..."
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
            <option value="ACTIVE">Đang áp dụng</option>
            <option value="INACTIVE">Ngừng áp dụng</option>
          </select>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Tên khuyến mãi</th>
              <th>Sản phẩm áp dụng</th>
              <th>Điểm thưởng</th>
              <th>Thời gian áp dụng</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách khuyến mãi...
                </td>
              </tr>
            ) : paginatedItems.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không tìm thấy chương trình khuyến mãi nào.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
                const active = item.status === 'ACTIVE';
                const imgSrc = resolveImg(item.productImageUrl || item.imageUrl);

                return (
                  <tr key={item.promotionId}>
                    <td style={{ fontWeight: 600 }}>{item.promotionName}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={item.productName}
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '1px solid #ede4d7',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '8px',
                              backgroundColor: '#f6efe4',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Coffee size={18} color="#9a6b16" />
                          </div>
                        )}
                        <span style={{ fontWeight: 500, color: '#2c1810' }}>
                          {item.productName || item.productId}
                        </span>
                      </div>
                    </td>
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
                        +{item.bonusPoint} điểm
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: '#4a3f3a' }}>
                      {formatDate(item.startDate)} → {formatDate(item.endDate)}
                    </td>
                    <td>
                      <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                        {active ? 'Đang áp dụng' : 'Ngừng áp dụng'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => navigate(`/admin/promotions/edit/${item.promotionId}`)}
                          title="Chỉnh sửa"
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
                          title={active ? 'Ngừng áp dụng' : 'Kích hoạt lại'}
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