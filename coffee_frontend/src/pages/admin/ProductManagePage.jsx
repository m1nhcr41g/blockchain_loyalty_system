import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Plus, Pencil, Ban, CheckCircle, Image as ImageIcon } from 'lucide-react';
import productApi from '../../api/productApi';
import './ProductPages.css';

const BACKEND_URL = 'http://localhost:5000';

export default function ProductManagePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await productApi.getAll();
      const payload = res.data?.data !== undefined ? res.data.data : res.data;
      let list = [];

      if (Array.isArray(payload)) {
        list = payload;
      } else if (payload && typeof payload === 'object') {
        list =
          payload.products ||
          payload.items ||
          payload.rows ||
          payload.list ||
          Object.values(payload).find((val) => Array.isArray(val)) ||
          [];
      }

      setProducts(list);
    } catch (err) {
      console.error('Lỗi tải danh sách sản phẩm:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const getImageUrl = (rawUrl) => {
    if (!rawUrl) return '';
    const normalized = rawUrl.replace(/\\/g, '/');
    if (normalized.includes('/uploads/')) {
      const relativePath = normalized.substring(normalized.indexOf('/uploads/'));
      return `${BACKEND_URL}${relativePath}`;
    }
    if (normalized.startsWith('http')) return normalized;
    return `${BACKEND_URL}${normalized.startsWith('/') ? '' : '/'}${normalized}`;
  };

  const handleToggleStatus = async (id, name, currentActive) => {
    const nextStatus = currentActive ? 'INACTIVE' : 'ACTIVE';
    const actionText = currentActive ? 'ngừng bán' : 'mở bán lại';
    if (!window.confirm(`Bạn có chắc muốn ${actionText} sản phẩm "${name}"?`)) return;

    try {
      await productApi.updateStatus(id, nextStatus);
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || `Cập nhật trạng thái (${actionText}) thất bại!`);
    }
  };

  const filtered = products.filter((p) => {
    const matchName = (p.productName || p.name || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const isActive = p.status === 'ACTIVE' || p.isAvailable === true;
    const currentStatus = isActive ? 'ACTIVE' : 'INACTIVE';
    const matchStatus = statusFilter ? currentStatus === statusFilter : true;
    return matchName && matchStatus;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Quản lý sản phẩm</h2>
          <p className="page-subtext">Quản lý thực đơn, giá bán và trạng thái hiển thị của sản phẩm.</p>
        </div>
        <Link to="/admin/products/add" className="btn-gold">
          <Plus size={18} /> Thêm sản phẩm
        </Link>
      </div>

      <div className="white-card">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: '320px' }}
            placeholder="Tìm kiếm theo tên sản phẩm..."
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
            <option value="ACTIVE">Đang bán</option>
            <option value="INACTIVE">Ngừng bán</option>
          </select>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Hình ảnh</th>
              <th>Tên sản phẩm</th>
              <th>Danh mục</th>
              <th>Giá bán</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách sản phẩm...
                </td>
              </tr>
            ) : paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không tìm thấy sản phẩm nào.
                </td>
              </tr>
            ) : (
              paginatedProducts.map((item) => {
                const id = item.productId || item.id;
                const name = item.productName || item.name;
                const imgSrc = getImageUrl(item.imageUrl);
                const active = item.status === 'ACTIVE' || item.isAvailable === true;

                return (
                  <tr key={id}>
                    <td>
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={name}
                          className="product-thumb-img thumb-img"
                          style={{
                            width: '48px',
                            height: '48px',
                            objectFit: 'cover',
                            borderRadius: '10px',
                          }}
                        />
                      ) : (
                        <div
                          className="product-thumb-placeholder thumb-img"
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
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{name}</td>
                    <td>{item.category || 'Coffee'}</td>
                    <td style={{ fontWeight: 500 }}>
                      {Number(item.price || 0).toLocaleString('vi-VN')} đ
                    </td>
                    <td>
                      <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                        {active ? 'Đang bán' : 'Ngừng bán'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => navigate(`/admin/products/edit/${id}`)}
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
                          title={active ? 'Ngừng bán' : 'Mở bán lại'}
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
              <strong>{filtered.length}</strong> sản phẩm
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