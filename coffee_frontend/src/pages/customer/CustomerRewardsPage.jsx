import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Gift,
  Coins,
  CheckCircle,
  AlertCircle,
  Wallet,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import customerApi from '../../api/customerApi';
import rewardApi from '../../api/rewardApi';
import redemptionApi from '../../api/redemptionApi';
import '../admin/ProductPages.css';
import './CustomerPages.css';

const API_ORIGIN = 'http://localhost:5000';

export default function CustomerRewardsPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [confirmReward, setConfirmReward] = useState(null);
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '', code: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const profileRes = await customerApi.getProfile();
      const profileData = profileRes.data?.data || profileRes.data;
      setProfile(profileData);
    } catch (err) {
      console.error('Lỗi tải hồ sơ khách hàng:', err);
    }

    try {
      const rewardRes = await rewardApi.getPublicAll();
      const rawRewards = rewardRes.data?.data !== undefined ? rewardRes.data.data : rewardRes.data;
      const list = Array.isArray(rawRewards)
        ? rawRewards
        : rawRewards?.items ||
          rawRewards?.rewards ||
          Object.values(rawRewards || {}).find((v) => Array.isArray(v)) ||
          [];

      const activeList = list.filter(
        (r) =>
          (r.status === undefined || r.status === 'ACTIVE') &&
          (r.isActive === undefined || r.isActive === true || r.isActive === 1)
      );
      setRewards(activeList);
    } catch (err) {
      console.error('Lỗi tải danh sách quà:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const currentPoints = Number(
    profile?.totalPoint ?? profile?.pointBalance ?? profile?.points ?? profile?.totalPoints ?? 0
  );
  const hasWallet = Boolean(profile?.walletAddress);

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
  };


  const getRequiredPoints = (item) =>
    Number(item?.requiredPoint ?? item?.pointRequired ?? item?.pointsRequired ?? 0);

  const handleConfirmRedeem = async () => {
    if (!confirmReward) return;
    const rewardId = confirmReward.rewardId || confirmReward.id;

    setRedeemLoading(true);
    setFeedback({ type: '', text: '', code: '' });
    try {
      const res = await redemptionApi.createRedemption({ rewardId });
      const data = res.data?.data || res.data;
      const code = data?.redemptionCode || data?.code || '';

      setConfirmReward(null);
      setFeedback({
        type: 'success',
        text: `Đổi quà "${confirmReward.rewardName || confirmReward.name}" thành công!`,
        code,
      });
      loadData();
    } catch (err) {
      setConfirmReward(null);
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Đổi quà thất bại! Vui lòng kiểm tra số dư điểm hoặc ví liên kết.',
        code: '',
      });
    } finally {
      setRedeemLoading(false);
    }
  };

  const filteredRewards = rewards.filter((r) => {
    const name = (r.rewardName || r.name || '').toLowerCase();
    const desc = (r.description || '').toLowerCase();
    return name.includes(searchTerm.toLowerCase()) || desc.includes(searchTerm.toLowerCase());
  });

  const modalRequiredPts = getRequiredPoints(confirmReward);

  return (
    <div>
      {/* Header + Thẻ số dư điểm */}
      <div className="page-top-bar" style={{ alignItems: 'center' }}>
        <div>
          <h2 className="page-heading">Đổi điểm thưởng</h2>
          <p className="page-subtext">
            Sử dụng điểm thưởng tích lũy để đổi đồ uống miễn phí và quà tặng hấp dẫn tại cửa hàng.
          </p>
        </div>

        <div className="cust-points-card">
          <div className="cust-points-icon">
            <Coins size={22} />
          </div>
          <div>
            <div className="cust-points-label">Điểm khả dụng của bạn</div>
            <div className="cust-points-value">
              {currentPoints.toLocaleString('vi-VN')} điểm
            </div>
          </div>
        </div>
      </div>

      {/* Nhắc nhở nếu chưa liên kết ví Blockchain */}
      {!loading && profile && !hasWallet && (
        <div
          className="cust-alert error"
          style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Wallet size={17} />
            <span>
              Bạn chưa liên kết ví Blockchain. Hãy liên kết ví trước khi thực hiện đổi điểm thưởng on-chain.
            </span>
          </div>
          <button
            type="button"
            className="btn-outline"
            style={{ padding: '5px 12px', fontSize: '12.5px', backgroundColor: '#fff' }}
            onClick={() => navigate('/customer/profile')}
          >
            Liên kết ví ngay
          </button>
        </div>
      )}

      {/* Thông báo kết quả đổi quà */}
      {feedback.text && (
        <div
          className={`cust-alert ${feedback.type === 'error' ? 'error' : 'success'}`}
          style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle size={17} />}
            <span>
              {feedback.text}
              {feedback.code && (
                <>
                  {' '}
                  Mã nhận quà của bạn: <strong>{feedback.code}</strong>
                </>
              )}
            </span>
          </div>
          {feedback.type === 'success' && (
            <button
              type="button"
              className="btn-gold"
              style={{ padding: '6px 12px', fontSize: '12.5px' }}
              onClick={() => navigate('/customer/history')}
            >
              Xem mã QR nhận quà <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {/* Thanh tìm kiếm quà */}
      <div className="white-card" style={{ marginBottom: '22px', padding: '16px 20px' }}>
        <input
          type="text"
          className="form-control"
          style={{ maxWidth: '380px' }}
          placeholder="Tìm kiếm quà tặng theo tên hoặc mô tả..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Danh sách quà tặng */}
      {loading ? (
        <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
          Đang tải danh sách quà đổi thưởng...
        </div>
      ) : filteredRewards.length === 0 ? (
        <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
          Hiện chưa có phần quà nào khả dụng.
        </div>
      ) : (
        <div className="cust-rewards-grid">
          {filteredRewards.map((item) => {
            const id = item.rewardId || item.id;
            const name = item.rewardName || item.name || 'Quà tặng';
            const requiredPts = getRequiredPoints(item);
            const stock = Number(item.stockQuantity ?? item.quantity ?? 0);
            const imgUrl = getImageUrl(item.imageUrl);

            const isOutOfStock = stock <= 0;
            const isEnoughPoints = currentPoints >= requiredPts;
            const canRedeem = !isOutOfStock && isEnoughPoints;

            return (
              <div key={id} className="cust-reward-card">
                <div className="cust-reward-img-wrap">
                  {imgUrl ? (
                    <img src={imgUrl} alt={name} className="cust-reward-img" />
                  ) : (
                    <Gift size={46} color="#c68b2c" />
                  )}
                  <span className={`cust-reward-stock-badge ${isOutOfStock ? 'out' : ''}`}>
                    {isOutOfStock ? 'Hết quà' : `Còn ${stock} phần`}
                  </span>
                </div>

                <div className="cust-reward-body">
                  <h3 className="cust-reward-name">{name}</h3>
                  <p className="cust-reward-desc">
                    {item.description || 'Đổi điểm tích lũy để nhận phần quà ưu đãi từ TriBean Coffee.'}
                  </p>

                  <div className="cust-reward-footer">
                    <span className="cust-reward-pts">
                      <Sparkles size={15} /> {requiredPts.toLocaleString('vi-VN')} điểm
                    </span>

                    <button
                      type="button"
                      className={canRedeem ? 'btn-gold' : 'btn-outline'}
                      style={{
                        padding: '7px 14px',
                        fontSize: '13px',
                        opacity: canRedeem ? 1 : 0.65,
                        cursor: canRedeem ? 'pointer' : 'not-allowed',
                      }}
                      disabled={!canRedeem}
                      onClick={() => setConfirmReward(item)}
                    >
                      {isOutOfStock ? 'Hết quà' : !isEnoughPoints ? 'Thiếu điểm' : 'Đổi quà'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xác nhận đổi quà */}
      {confirmReward && (
        <div className="cust-modal-overlay" onClick={() => !redeemLoading && setConfirmReward(null)}>
          <div className="cust-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, marginBottom: '6px' }}>Xác nhận đổi điểm thưởng</h3>
            <p style={{ fontSize: '13.5px', color: '#6e5d54', margin: 0 }}>
              Bạn có chắc chắn muốn sử dụng điểm thưởng để đổi phần quà này?
            </p>

            <div className="cust-summary-box">
              <div className="cust-summary-row">
                <span style={{ color: '#8c7a6b' }}>Phần quà:</span>
                <strong>{confirmReward.rewardName || confirmReward.name}</strong>
              </div>
              <div className="cust-summary-row">
                <span style={{ color: '#8c7a6b' }}>Số dư hiện tại:</span>
                <span>{currentPoints.toLocaleString('vi-VN')} điểm</span>
              </div>
              <div className="cust-summary-row">
                <span style={{ color: '#8c7a6b' }}>Điểm quy đổi:</span>
                <strong style={{ color: '#b71c1c' }}>
                  -{modalRequiredPts.toLocaleString('vi-VN')} điểm
                </strong>
              </div>
              <div
                className="cust-summary-row"
                style={{ paddingTop: '8px', borderTop: '1px dashed #dfd2c0' }}
              >
                <span style={{ color: '#8c7a6b' }}>Số dư còn lại dự kiến:</span>
                <strong style={{ color: '#1b5e20' }}>
                  {(currentPoints - modalRequiredPts).toLocaleString('vi-VN')} điểm
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn-outline"
                disabled={redeemLoading}
                onClick={() => setConfirmReward(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn-gold"
                disabled={redeemLoading}
                onClick={handleConfirmRedeem}
              >
                {redeemLoading ? 'Đang xử lý...' : 'Xác nhận đổi quà'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}