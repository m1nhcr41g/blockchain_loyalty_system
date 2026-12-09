import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import promotionApi from '../../api/promotionApi';
import productApi from '../../api/productApi';
import './ProductPages.css';

export default function PromotionFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [promoTypes, setPromoTypes] = useState([{ code: 'BONUS_POINT', label: 'Cộng điểm thưởng' }]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    productId: '',
    promotionName: '',
    promotionType: 'BONUS_POINT',
    bonusPoint: '',
    startDate: '',
    endDate: '',
  });

  // Chuyển ISO Date từ DB sang YYYY-MM-DD cho thẻ input type="date"
  const toInputDate = (isoStr) => {
    if (!isoStr) return '';
    return new Date(isoStr).toISOString().split('T')[0];
  };

  useEffect(() => {
    const initData = async () => {
      try {
        // 1. Lấy danh sách sản phẩm ACTIVE để chọn áp dụng
        const prodRes = await productApi.getAll();
        const prodPayload = prodRes.data?.data !== undefined ? prodRes.data.data : prodRes.data;
        const prodList = Array.isArray(prodPayload)
          ? prodPayload
          : prodPayload?.items || Object.values(prodPayload || {}).find((v) => Array.isArray(v)) || [];
        const activeProducts = prodList.filter((p) => p.status === 'ACTIVE');
        setProducts(activeProducts);

        // 2. Lấy loại khuyến mãi từ /promotions/types
        const typeRes = await promotionApi.getTypes();
        const typeList = typeRes.data?.data || typeRes.data;
        if (Array.isArray(typeList) && typeList.length > 0) {
          setPromoTypes(typeList);
        }

        // 3. Nếu là chế độ Sửa thì nạp dữ liệu khuyến mãi cũ
        if (isEditMode) {
          const detailRes = await promotionApi.getById(id);
          const item = detailRes.data?.data || detailRes.data;
          if (item) {
            setFormData({
              productId: item.productId || '',
              promotionName: item.promotionName || '',
              promotionType: item.promotionType || 'BONUS_POINT',
              bonusPoint: item.bonusPoint || '',
              startDate: toInputDate(item.startDate),
              endDate: toInputDate(item.endDate),
            });
          }
        } else if (activeProducts.length > 0) {
          setFormData((prev) => ({ ...prev, productId: activeProducts[0].productId }));
        }
      } catch (err) {
        console.error('Lỗi tải dữ liệu form khuyến mãi:', err);
      }
    };

    initData();
  }, [id, isEditMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        productId: formData.productId,
        promotionName: formData.promotionName,
        promotionType: formData.promotionType,
        bonusPoint: Number(formData.bonusPoint),
        startDate: formData.startDate,
        endDate: formData.endDate,
      };

      if (isEditMode) {
        await promotionApi.update(id, payload);
      } else {
        await promotionApi.create(payload);
      }
      navigate('/admin/promotions');
    } catch (err) {
      alert(err.response?.data?.message || 'Lưu khuyến mãi thất bại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">{isEditMode ? 'Chỉnh sửa khuyến mãi' : 'Thêm khuyến mãi mới'}</h2>
          <p className="page-subtext">
            {isEditMode
              ? 'Cập nhật thông tin chi tiết chương trình khuyến mãi cộng điểm.'
              : 'Tạo chương trình khuyến mãi cộng điểm thưởng cho sản phẩm đang bán.'}
          </p>
        </div>
        <Link to="/admin/promotions" className="btn-outline">
          <ArrowLeft size={16} /> Quay lại danh sách
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="form-two-col">
        {/* Cột trái: Thông tin chương trình khuyến mãi */}
        <div className="white-card">
          <h3 className="card-section-title">Thông tin khuyến mãi</h3>

          <div className="form-field">
            <label>Tên khuyến mãi *</label>
            <input
              type="text"
              className="form-control"
              placeholder="VD: Thưởng điểm Cà phê sữa đá cuối tuần"
              required
              value={formData.promotionName}
              onChange={(e) => setFormData({ ...formData, promotionName: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Sản phẩm áp dụng (Chỉ sản phẩm đang bán) *</label>
            <select
              className="form-control"
              required
              value={formData.productId}
              onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
            >
              <option value="" disabled>
                -- Chọn sản phẩm --
              </option>
              {products.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.productName} ({Number(p.price || 0).toLocaleString('vi-VN')} đ)
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-field">
              <label>Loại khuyến mãi *</label>
              <select
                className="form-control"
                value={formData.promotionType}
                onChange={(e) => setFormData({ ...formData, promotionType: e.target.value })}
              >
                {promoTypes.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.label} ({t.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Điểm thưởng cộng thêm *</label>
              <input
                type="number"
                className="form-control"
                min="1"
                step="1"
                required
                placeholder="VD: 15"
                value={formData.bonusPoint}
                onChange={(e) => setFormData({ ...formData, bonusPoint: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Cột phải: Thời gian áp dụng & Nút lưu */}
        <div className="right-col-stack">
          <div className="white-card">
            <h3 className="card-section-title">Thời gian áp dụng</h3>

            <div className="form-field">
              <label>Ngày bắt đầu *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Ngày kết thúc *</label>
              <input
                type="date"
                className="form-control"
                required
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn-gold" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? 'Đang lưu...' : isEditMode ? 'Cập nhật khuyến mãi' : 'Tạo khuyến mãi'}
          </button>

          <Link to="/admin/promotions" className="btn-outline" style={{ width: '100%', padding: '11px' }}>
            Hủy
          </Link>
        </div>
      </form>
    </div>
  );
}