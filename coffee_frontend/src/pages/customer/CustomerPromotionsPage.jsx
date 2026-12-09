import { useEffect, useState } from 'react';
import { Coffee, Calendar, Store, Sparkles, Search } from 'lucide-react';
import promotionApi from '../../api/promotionApi';
import '../admin/ProductPages.css';
import './CustomerPages.css';

const API_BASE = 'http://localhost:5000';

export default function CustomerPromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadPromotions = async () => {
      setLoading(true);
      try {
        const res = await promotionApi.getPublicAll({ limit: 100 });
        const raw = res.data?.data !== undefined ? res.data.data : res.data;
        const list = Array.isArray(raw)
          ? raw
          : raw?.items ||
            raw?.promotions ||
            Object.values(raw || {}).find((v) => Array.isArray(v)) ||
            [];

        const activeList = list.filter((p) => !p.status || p.status === 'ACTIVE');
        setPromotions(activeList);
      } catch (err) {
        console.error('Lỗi tải danh sách khuyến mãi:', err);
      } finally {
        setLoading(false);
      }
    };

    loadPromotions();
  }, []);

  const resolveImg = (url) => {
    if (!url) return '';
    return url.startsWith('http') ? url : `${API_BASE}${url}`;
  };

  const formatDate = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return val;
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const filtered = promotions.filter((p) => {
    const name = (p.promotionName || '').toLowerCase();
    const product = (p.productName || '').toLowerCase();
    const q = searchTerm.toLowerCase();
    return name.includes(q) || product.includes(q);
  });

  return (
    <div>
      {/* Header */}
      <div className="page-top-bar" style={{ alignItems: 'center' }}>
        <div>
          <h2 className="page-heading">Khuyến mãi & Ưu đãi tại quầy</h2>
          <p className="page-subtext">
            Xem các món đồ uống đang được tặng thêm điểm thưởng khi mua trực tiếp tại cửa hàng TriBean Coffee.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#fdf3dc',
            color: '#9a6b16',
            padding: '10px 16px',
            borderRadius: '12px',
            fontWeight: 600,
            fontSize: '13.5px',
          }}
        >
          <Store size={18} /> Áp dụng trực tiếp khi mua tại quầy
        </div>
      </div>

      {/* Thanh tìm kiếm */}
      <div className="white-card" style={{ marginBottom: '22px', padding: '16px 20px' }}>
        <div style={{ position: 'relative', maxWidth: '400px' }}>
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '36px' }}
            placeholder="Tìm theo tên khuyến mãi hoặc tên đồ uống..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Search
            size={16}
            color="#8c7a6b"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
        </div>
      </div>

      {/* Danh sách khuyến mãi */}
      {loading ? (
        <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
          Đang tải danh sách khuyến mãi...
        </div>
      ) : filtered.length === 0 ? (
        <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
          Hiện chưa có chương trình khuyến mãi nào đang diễn ra.
        </div>
      ) : (
        <div className="cust-rewards-grid">
          {filtered.map((item) => {
            const imgSrc = resolveImg(item.productImageUrl || item.imageUrl);
            const bonus = Number(item.bonusPoint || 0);

            return (
              <div
                key={item.promotionId}
                className="cust-promo-card"
                style={{ padding: 0, overflow: 'hidden' }}
              >
                {/* Ảnh sản phẩm áp dụng */}
                <div
                  style={{
                    position: 'relative',
                    height: '230px',
                    backgroundColor: '#faf7f2',
                    borderBottom: '1px solid #f2ece3',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '14px',
                    overflow: 'hidden',
                  }}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={item.productName || item.promotionName}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        borderRadius: '10px',
                      }}
                    />
                  ) : (
                    <Coffee size={48} color="#c68b2c" />
                  )}

                  {/* Nhãn điểm thưởng nổi trên ảnh */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: '#2c1810',
                      color: '#fdf3dc',
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '5px 11px',
                      borderRadius: '999px',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.14)',
                    }}
                  >
                    <Sparkles size={13} color="#e5b869" /> Tặng +{bonus.toLocaleString('vi-VN')} điểm
                  </span>

                  <span
                    className="status-pill active"
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.08)',
                    }}
                  >
                    Đang áp dụng
                  </span>
                </div>

                {/* Nội dung khuyến mãi */}
                <div
                  style={{
                    padding: '18px 20px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    flex: 1,
                    gap: '14px',
                  }}
                >
                  <div>
                    {/* Tên sản phẩm được áp dụng */}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#fdf3dc',
                        color: '#9a6b16',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '8px',
                        marginBottom: '10px',
                      }}
                    >
                      <Coffee size={14} /> Món áp dụng: {item.productName || 'Sản phẩm tại quầy'}
                    </div>

                    <h3 style={{ margin: '0 0 6px', fontSize: '17px', color: '#2c1810' }}>
                      {item.promotionName}
                    </h3>
                    <p style={{ margin: 0, fontSize: '13.5px', color: '#6e5d54', lineHeight: 1.5 }}>
                      Nhận ngay <strong>+{bonus.toLocaleString('vi-VN')} điểm thưởng</strong> khi gọi món{' '}
                      <strong>{item.productName || 'này'}</strong> tại quầy.
                    </p>
                  </div>

                  <div>
                    <div className="cust-promo-meta">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Calendar size={14} color="#9a6b16" />
                        <span>
                          Thời gian: <strong>{formatDate(item.startDate)}</strong> –{' '}
                          <strong>{formatDate(item.endDate)}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="cust-promo-note">
                      * Cung cấp email hoặc số điện thoại thành viên cho nhân viên thu ngân để áp dụng.
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}