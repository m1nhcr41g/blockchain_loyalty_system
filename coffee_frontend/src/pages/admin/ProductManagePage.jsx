import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Image as ImageIcon } from 'lucide-react';
import productApi from '../../api/productApi';
import './ProductPages.css';

const BACKEND_URL = 'http://localhost:5000';

export default function ProductManagePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5; // Số sản phẩm hiển thị trên mỗi trang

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

  // Reset về trang 1 mỗi khi gõ từ khóa tìm kiếm
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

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

  const handleDelete = async (item) => {
    if (!window.confirm(`Bạn có chắc muốn ngừng bán "${item.productName}" không?`)) return;
    try {
      await productApi.updateStatus(item.productId, 'INACTIVE');
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Cập nhật trạng thái thất bại!');
    }
  };

  const filtered = products.filter((item) =>
    (item.productName || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Tính toán dữ liệu phân trang
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filtered.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Products Management</h2>
          <p className="page-subtext">Manage your coffee menu, pricing, and product availability.</p>
        </div>
        <Link to="/admin/products/add" className="btn-gold">
          <Plus size={18} /> Add New Product
        </Link>
      </div>

      <div className="white-card">
        <div style={{ marginBottom: '18px', maxWidth: '340px' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Search product by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Loading products...
                </td>
              </tr>
            ) : paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  No products found.
                </td>
              </tr>
            ) : (
              paginatedProducts.map((item) => {
                const id = item.productId;
                const imgSrc = getImageUrl(item.imageUrl);
                const active = item.status === 'ACTIVE';

                return (
                  <tr key={id}>
                    <td>
                      {imgSrc ? (
                        <img src={imgSrc} alt={item.productName} className="thumb-img" />
                      ) : (
                        <div
                          className="thumb-img"
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <ImageIcon size={18} color="#8c7a6b" />
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.productName}</td>
                    <td>{item.category || '—'}</td>
                    <td>{Number(item.price || 0).toLocaleString('vi-VN')} đ</td>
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
                          onClick={() => navigate(`/admin/products/edit/${id}`)}
                          title="Edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{ padding: '6px 10px', color: '#b71c1c', borderColor: '#f5c6cb' }}
                          onClick={() => handleDelete(item)}
                          title="Delete"
                        >
                          <Trash2 size={15} />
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