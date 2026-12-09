import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Pencil, Ban, CheckCircle, Gift } from 'lucide-react';
import rewardApi from '../../api/rewardApi';
import './ProductPages.css';

export default function RewardManagePage() {
  const navigate = useNavigate();
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchRewards = async () => {
    setLoading(true);
    try {
      // Lấy tối đa 100 bản ghi để lọc và phân trang mượt mà trên giao diện
      const res = await rewardApi.getAll({ page: 1, limit: 100 });
      const payload = res.data?.data !== undefined ? res.data.data : res.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.items || Object.values(payload || {}).find((v) => Array.isArray(v)) || [];
      setRewards(list);
    } catch (err) {
      console.error('Lỗi tải danh sách quà tặng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const handleToggleStatus = async (id, name, currentActive) => {
    const nextStatus = currentActive ? 'INACTIVE' : 'ACTIVE';
    const actionText = currentActive ? 'ngừng áp dụng' : 'kích hoạt lại';
    if (!window.confirm(`Bạn có chắc muốn ${actionText} quà tặng "${name}"?`)) return;

    try {
      await rewardApi.updateStatus(id, nextStatus);
      fetchRewards();
    } catch (err) {
      alert(err.response?.data?.message || `Cập nhật trạng thái (${actionText}) thất bại!`);
    }
  };

  const filtered = rewards.filter((r) => {
    const matchName = (r.rewardName || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const isActive = r.status === 'ACTIVE';
    const currentStatus = isActive ? 'ACTIVE' : 'INACTIVE';
    const matchStatus = statusFilter ? currentStatus === statusFilter : true;
    return matchName && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRewards = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Quản lý quà đổi thưởng</h2>
          <p className="page-subtext">Quản lý danh mục quà tặng, mức điểm quy đổi và số lượng tồn kho.</p>
        </div>
        <Link to="/admin/rewards/add" className="btn-gold">
          <Plus size={18} /> Thêm quà đổi thưởng
        </Link>
      </div>

      <div className="white-card">
        {/* Thanh tìm kiếm & lọc trạng thái */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '320px' }}
            placeholder="Tìm kiếm theo tên quà tặng..."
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
              <th>Hình ảnh</th>
              <th>Tên quà tặng</th>
              <th>Điểm quy đổi</th>
              <th>Tồn kho</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách quà tặng...
                </td>
              </tr>
            ) : paginatedRewards.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không tìm thấy quà tặng nào.
                </td>
              </tr>
            ) : (
              paginatedRewards.map((item) => {
                const id = item.rewardId;
                const name = item.rewardName;
                const active = item.status === 'ACTIVE';

                return (
                  <tr key={id}>
                    <td>
                      {item.imageUrl ? (
                        <img
                          src={
                            item.imageUrl.startsWith('http')
                              ? item.imageUrl
                              : `http://localhost:5000${item.imageUrl}`
                          }
                          alt={name}
                          style={{
                            width: '48px',
                            height: '48px',
                            objectFit: 'cover',
                            borderRadius: '10px',
                            border: '1px solid #efe7dc',
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '10px',
                            backgroundColor: '#f8f4ee',
                            border: '1px solid #efe7dc',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#a39589',
                          }}
                        >
                          <Gift size={18} />
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{name}</div>
                      {item.description && (
                        <div style={{ fontSize: '12px', color: '#8c7a6b', marginTop: '2px' }}>
                          {item.description}
                        </div>
                      )}
                    </td>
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
                        {Number(item.requiredPoint || 0).toLocaleString('vi-VN')} điểm
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      {item.quantity > 0 ? (
                        <span>{item.quantity}</span>
                      ) : (
                        <span style={{ color: '#b71c1c', fontWeight: 600 }}>0 (Hết hàng)</span>
                      )}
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
                          onClick={() => navigate(`/admin/rewards/edit/${id}`)}
                          title="Chỉnh sửa"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{
                            padding: '6px 10px',
                            color: active ? '#b71c1c' : '#2e7d32',
                            borderColor: active ? '#f5c6cb' : '#c8e6c9',
                          }}
                          onClick={() => handleToggleStatus(id, name, active)}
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
              <strong>{filtered.length}</strong> quà tặng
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