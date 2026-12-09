import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Plus } from 'lucide-react';
import productApi from '../../api/productApi';
import './ProductPages.css';

const BACKEND_URL = 'http://localhost:5000';

export default function ProductFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    productName: '',
    category: 'Coffee',
    price: '',
    status: 'ACTIVE',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;
    const loadProduct = async () => {
      try {
        const res = await productApi.getById(id);
        const item = res.data?.data || res.data;
        if (item) {
          setFormData({
            productName: item.productName || '',
            category: item.category || 'Coffee',
            price: item.price || '',
            status: item.status || 'ACTIVE',
          });
          if (item.imageUrl) {
            setImagePreview(
              item.imageUrl.startsWith('http')
                ? item.imageUrl
                : `${BACKEND_URL}${item.imageUrl.startsWith('/') ? '' : '/'}${item.imageUrl}`
            );
          }
        }
      } catch (err) {
        alert('Không tải được thông tin sản phẩm!');
      }
    };
    loadProduct();
  }, [id, isEditMode]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('productName', formData.productName);
      payload.append('category', formData.category);
      payload.append('price', formData.price);
      payload.append('status', formData.status);
      if (imageFile) {
        payload.append('image', imageFile);
      }

      if (isEditMode) {
        await productApi.update(id, payload);
      } else {
        await productApi.create(payload);
      }
      navigate('/admin/products');
    } catch (err) {
      alert(err.response?.data?.message || 'Lưu sản phẩm thất bại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">{isEditMode ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
          <p className="page-subtext">
            {isEditMode
              ? 'Cập nhật thông tin chi tiết, giá bán hoặc hình ảnh sản phẩm.'
              : 'Điền thông tin chi tiết để thêm sản phẩm mới vào thực đơn.'}
          </p>
        </div>
        <Link to="/admin/products" className="btn-outline">
          <ArrowLeft size={16} /> Quay lại danh sách
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="form-two-col">
        {/* Khối bên trái: Thông tin sản phẩm */}
        <div className="white-card">
          <h3 className="card-section-title">Thông tin sản phẩm</h3>

          <div className="form-field">
            <label>Tên sản phẩm *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Ví dụ: Cà Phê Sữa Đá, Trà sen vàng"
              required
              value={formData.productName}
              onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-field">
              <label>Danh mục *</label>
              <select
                className="form-control"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="Coffee">Coffee</option>
                <option value="Tea">Tea</option>
                <option value="Trà">Trà</option>
                <option value="Milk Tea">Milk Tea</option>
                <option value="Matcha">Matcha</option>
                <option value="Pastry">Pastry</option>
              </select>
            </div>

            <div className="form-field">
              <label>Giá bán (VNĐ) *</label>
              <input
                type="number"
                className="form-control"
                min="0"
                step="1000"
                required
                placeholder="35000"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Khối bên phải: Hình ảnh + Trạng thái + Nút hành động */}
        <div className="right-col-stack">
          <div className="white-card">
            <h3 className="card-section-title">Hình ảnh chính</h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <div className="upload-dropzone" onClick={() => fileInputRef.current?.click()}>
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="upload-preview-full" />
              ) : (
                <>
                  <Plus size={26} color="#8c7a6b" style={{ marginBottom: '8px' }} />
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#261710' }}>
                    Nhấn để tải ảnh lên
                  </div>
                  <div style={{ fontSize: '12px', color: '#8c7a6b', marginTop: '4px' }}>
                    Hỗ trợ PNG, JPG tối đa 5MB
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="white-card">
            <h3 className="card-section-title">Trạng thái</h3>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="ACTIVE">Đang bán</option>
              <option value="INACTIVE">Ngừng bán</option>
            </select>
          </div>

          <button
            type="submit"
            className="btn-gold"
            style={{ width: '100%', padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Đang lưu...' : isEditMode ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm'}
          </button>

          <Link
            to="/admin/products"
            className="btn-outline"
            style={{ width: '100%', padding: '11px' }}
          >
            Hủy
          </Link>
        </div>
      </form>
    </div>
  );
}