import { useEffect, useState } from 'react';
import {
  Gift,
  History,
  QrCode,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  CheckCircle,
  Clock,
} from 'lucide-react';
import customerApi from '../../api/customerApi';
import redemptionApi from '../../api/redemptionApi';
import transactionApi from '../../api/transactionApi';
import '../admin/ProductPages.css';
import './CustomerPages.css';

export default function CustomerWalletHistoryPage() {
  const [activeTab, setActiveTab] = useState('vouchers'); // 'vouchers' | 'points'
  const [profile, setProfile] = useState(null);
  const [redemptions, setRedemptions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal hiển thị mã QR nhận quà tại quầy
  const [selectedVoucher, setSelectedVoucher] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const profileRes = await customerApi.getProfile();
      setProfile(profileRes.data?.data || profileRes.data);
    } catch (err) {
      console.error('Lỗi tải hồ sơ:', err);
    }

    try {
      const redRes = await redemptionApi.getMyRedemptions();
      const raw = redRes.data?.data !== undefined ? redRes.data.data : redRes.data;
      const list = Array.isArray(raw)
        ? raw
        : raw?.items ||
          raw?.redemptions ||
          Object.values(raw || {}).find((v) => Array.isArray(v)) ||
          [];
      setRedemptions(list);
    } catch (err) {
      console.error('Lỗi tải danh sách quà đã đổi:', err);
    }

    try {
      const txRes = await transactionApi.getTransactions({ page: 1, limit: 100 });
      const rawTx = txRes.data?.data !== undefined ? txRes.data.data : txRes.data;
      const txList = Array.isArray(rawTx)
        ? rawTx
        : rawTx?.items ||
          rawTx?.transactions ||
          Object.values(rawTx || {}).find((v) => Array.isArray(v)) ||
          [];
      setTransactions(txList);
    } catch (err) {
      console.error('Lỗi tải lịch sử giao dịch điểm:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentPoints = Number(
    profile?.totalPoint ?? profile?.pointBalance ?? profile?.points ?? 0
  );

  const formatDateTime = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return val;
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    });
  };

  const shortenHash = (hash) => {
    if (!hash) return 'Đang đồng bộ...';
    if (hash.length <= 16) return hash;
    return `${hash.slice(0, 8)}...${hash.slice(-6)}`;
  };

  const isDelivered = (status) => {
    const s = (status || '').toUpperCase();
    return s === 'DELIVERED' || s === 'COMPLETED' || s === 'USED';
  };

  return (
    <div>
      {/* Header + Thẻ điểm */}
      <div className="page-top-bar" style={{ alignItems: 'center' }}>
        <div>
          <h2 className="page-heading">Quà của tôi & Lịch sử điểm</h2>
          <p className="page-subtext">
            Quản lý mã QR nhận quà tại cửa hàng và theo dõi lịch sử tích điểm, đổi thưởng on-chain.
          </p>
        </div>

        <div className="cust-points-card">
          <div className="cust-points-icon">
            <Coins size={22} />
          </div>
          <div>
            <div className="cust-points-label">Số dư điểm hiện tại</div>
            <div className="cust-points-value">
              {currentPoints.toLocaleString('vi-VN')} điểm
            </div>
          </div>
        </div>
      </div>

      {/* Thanh chuyển Tab */}
      <div className="cust-tabs">
        <button
          type="button"
          className={`cust-tab-btn ${activeTab === 'vouchers' ? 'active' : ''}`}
          onClick={() => setActiveTab('vouchers')}
        >
          <Gift size={16} /> Quà của tôi ({redemptions.length})
        </button>
        <button
          type="button"
          className={`cust-tab-btn ${activeTab === 'points' ? 'active' : ''}`}
          onClick={() => setActiveTab('points')}
        >
          <History size={16} /> Lịch sử điểm ({transactions.length})
        </button>
      </div>

      {loading ? (
        <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
          Đang tải dữ liệu...
        </div>
      ) : activeTab === 'vouchers' ? (
        /* TAB 1: QUÀ CỦA TÔI */
        redemptions.length === 0 ? (
          <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
            Bạn chưa đổi phần quà nào. Hãy sang mục <strong>Đổi điểm thưởng</strong> để đổi quà nhé!
          </div>
        ) : (
          <div className="cust-voucher-grid">
            {redemptions.map((item) => {
              const id = item.redemptionId || item.id;
              const code = item.redemptionCode || item.code || id;
              const rewardName =
                item.rewardName || item.reward?.rewardName || item.reward?.name || 'Phần quà ưu đãi';
              const usedPts = Number(
                item.pointUsed ?? item.pointsUsed ?? item.requiredPoint ?? item.reward?.requiredPoint ?? 0
              );
              const delivered = isDelivered(item.status);

              return (
                <div key={id} className="cust-voucher-card">
                  <div>
                    <div className="cust-voucher-top">
                      <h3 style={{ margin: 0, fontSize: '16px', color: '#2c1810' }}>{rewardName}</h3>
                      <span className={`status-pill ${delivered ? 'inactive' : 'active'}`}>
                        {delivered ? 'Đã nhận quà' : 'Chờ nhận quà'}
                      </span>
                    </div>

                    <div style={{ fontSize: '12.5px', color: '#8c7a6b', marginTop: '6px' }}>
                      Đổi lúc: {formatDateTime(item.createdAt || item.redeemedAt)}
                      {usedPts > 0 && ` • Đã dùng ${usedPts.toLocaleString('vi-VN')} điểm`}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      paddingTop: '12px',
                      borderTop: '1px solid #f2ece3',
                    }}
                  >
                    <span className="cust-voucher-code">{code}</span>

                    <button
                      type="button"
                      className={delivered ? 'btn-outline' : 'btn-gold'}
                      style={{ padding: '7px 12px', fontSize: '13px' }}
                      onClick={() => setSelectedVoucher(item)}
                    >
                      <QrCode size={15} /> {delivered ? 'Xem chi tiết' : 'Hiện mã QR'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* TAB 2: LỊCH SỬ CỘNG / TRỪ ĐIỂM */
        <div className="white-card">
          <table className="clean-table">
            <thead>
              <tr>
                <th>Loại giao dịch</th>
                <th>Biến động điểm</th>
                <th>Mô tả / Nguồn</th>
                <th>Thời gian</th>
                <th>Mã giao dịch Blockchain</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '28px', color: '#8c7a6b' }}>
                    Chưa có lịch sử giao dịch điểm nào.
                  </td>
                </tr>
              ) : (
                transactions.map((tx, idx) => {
                  const id = tx.transactionId || tx.id || idx;
                  const type = (tx.type || tx.transactionType || '').toUpperCase();
                  const rawPts = Number(
                    tx.point ?? tx.pointAmount ?? tx.points ?? tx.amount ?? 0
                  );
                  const pts = Math.abs(Number.isFinite(rawPts) ? rawPts : 0);
                  const isEarn =
                    type === 'EARN' ||
                    type === 'ADD' ||
                    (rawPts > 0 && type !== 'REDEEM');
                  const txHash = tx.txHash || tx.transactionHash || tx.blockchainTxHash;
                  const status = (tx.status || 'SUCCESS').toUpperCase();

                  return (
                    <tr key={id}>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontWeight: 600,
                            color: isEarn ? '#1b5e20' : '#9a6b16',
                          }}
                        >
                          {isEarn ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                          {isEarn ? 'Tích điểm' : 'Đổi quà'}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: isEarn ? '#1b5e20' : '#b71c1c' }}>
                          {isEarn ? '+' : '-'}
                          {pts.toLocaleString('vi-VN')} điểm
                        </strong>
                      </td>
                      <td style={{ color: '#5c493e' }}>
                        {tx.description || tx.note || (isEarn ? 'Tích điểm hóa đơn tại quầy' : 'Đổi quà thưởng')}
                      </td>
                      <td style={{ fontSize: '13px', color: '#6e5d54' }}>
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td>
                        <span className="cust-tx-hash" title={txHash || ''}>
                          {shortenHash(txHash)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            status === 'SUCCESS' || status === 'CONFIRMED' ? 'active' : 'inactive'
                          }`}
                        >
                          {status === 'SUCCESS' || status === 'CONFIRMED' ? 'Thành công' : status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal hiển thị Mã QR nhận quà tại quầy */}
      {selectedVoucher && (() => {
        const code =
          selectedVoucher.redemptionCode || selectedVoucher.code || selectedVoucher.redemptionId || selectedVoucher.id;
        const rewardName =
          selectedVoucher.rewardName ||
          selectedVoucher.reward?.rewardName ||
          selectedVoucher.reward?.name ||
          'Phần quà ưu đãi';
        const delivered = isDelivered(selectedVoucher.status);
        const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
          code
        )}`;

        return (
          <div className="cust-modal-overlay" onClick={() => setSelectedVoucher(null)}>
            <div
              className="cust-modal-box"
              style={{ textAlign: 'center' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: delivered ? '#1b5e20' : '#9a6b16',
                  }}
                >
                  {delivered ? <CheckCircle size={15} /> : <Clock size={15} />}
                  {delivered ? 'ĐÃ GIAO QUÀ THÀNH CÔNG' : 'ĐƯA MÃ NÀY CHO NHÂN VIÊN QUẦY'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedVoucher(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#6e5d54' }}
                >
                  <X size={20} />
                </button>
              </div>

              <h3 style={{ margin: '12px 0 4px', fontSize: '18px' }}>{rewardName}</h3>
              <p style={{ margin: 0, fontSize: '13px', color: '#6e5d54' }}>
                Nhân viên quầy sẽ quét mã QR hoặc nhập mã bên dưới để xác nhận giao quà.
              </p>

              <div className="cust-qr-box">
                <img
                  src={qrImageUrl}
                  alt={`QR ${code}`}
                  style={{
                    width: '190px',
                    height: '190px',
                    borderRadius: '10px',
                    backgroundColor: '#fff',
                    padding: '8px',
                    border: '1px solid #eadfce',
                  }}
                />
                <div
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '18px',
                    fontWeight: 800,
                    letterSpacing: '1.5px',
                    color: '#2c1810',
                  }}
                >
                  {code}
                </div>
              </div>

              <button
                type="button"
                className="btn-gold"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setSelectedVoucher(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}