import { useEffect, useMemo, useState } from 'react';
import {
  Gift,
  Search,
  PackageCheck,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Eye,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import redemptionApi from '../../api/redemptionApi.js';
import '../admin/ProductPages.css';

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getErrMsg(err, fallback) {
  return err?.response?.data?.message || err?.message || fallback;
}

export default function StaffRedemptionsPage() {
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [codeInput, setCodeInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [deliveringId, setDeliveringId] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchRedemptions = async () => {
    setLoading(true);
    try {
      const res = await redemptionApi.getAll();
      const rawData = res?.data?.data !== undefined ? res.data.data : res?.data;
      const list = Array.isArray(rawData)
        ? rawData
        : rawData?.redemptions || rawData?.items || rawData?.rows || [];
      setRedemptions(list);
    } catch (err) {
      if (err?.response?.status !== 403) {
        toast.error(getErrMsg(err, 'Không tải được danh sách đổi quà!'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRedemptions();
  }, []);

  const handleLookupCode = async (e) => {
    e.preventDefault();
    const cleanCode = codeInput.trim();
    if (!cleanCode) {
      toast.error('Vui lòng nhập mã đổi quà (redemptionCode)');
      return;
    }

    setLookupLoading(true);
    setLookupResult(null);
    try {
      const res = await redemptionApi.getByCode(cleanCode);
      const data = res?.data?.data ?? res?.data ?? res;
      const found = data?.redemption || data;
      if (!found || (!found.redemptionCode && !found.redemptionId && !found.id)) {
        toast.error('Không tìm thấy mã đổi quà này');
      } else {
        setLookupResult(found);
      }
    } catch (err) {
      toast.error(getErrMsg(err, 'Không tra cứu được mã đổi quà!'));
    } finally {
      setLookupLoading(false);
    }
  };

  const isBlockchainConfirmed = (item) => {
    const chainStatus = String(
      item?.blockchainStatus || item?.txStatus || item?.transactionStatus || ''
    ).toUpperCase();
    if (chainStatus === 'CONFIRMED' || chainStatus === 'SUCCESS' || chainStatus === 'MINED') {
      return true;
    }
    return Boolean(item?.isBlockchainConfirmed || item?.confirmedOnChain || item?.txHash);
  };

  const canDeliver = (item) => {
    const status = String(item?.status || '').toUpperCase();
    if (status === 'DELIVERED') return false;
    return isBlockchainConfirmed(item) || status === 'CONFIRMED' || status === 'READY';
  };

  const handleDeliverReward = async (item) => {
    const id = item.redemptionId ?? item.id;
    if (!id) return;

    setDeliveringId(id);
    try {
      await redemptionApi.confirmDelivery(id);
      toast.success(`Đã xác nhận giao quà cho mã ${item.redemptionCode || `#${id}`} (DELIVERED)`);
      await fetchRedemptions();

      if (lookupResult && (lookupResult.redemptionId ?? lookupResult.id) === id) {
        setLookupResult((prev) => ({ ...prev, status: 'DELIVERED' }));
      }
      if (selectedItem && (selectedItem.redemptionId ?? selectedItem.id) === id) {
        setSelectedItem((prev) => ({ ...prev, status: 'DELIVERED' }));
      }
    } catch (err) {
      toast.error(getErrMsg(err, 'Xác nhận giao quà thất bại!'));
    } finally {
      setDeliveringId(null);
    }
  };

  const filteredRedemptions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return redemptions.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;

      const codeStr = String(item.redemptionCode || '').toLowerCase();
      const rewardStr = String(item.rewardName || item.productName || '').toLowerCase();
      const customerStr = String(
        item.customerName || item.customerPhone || item.phone || ''
      ).toLowerCase();
      return codeStr.includes(q) || rewardStr.includes(q) || customerStr.includes(q);
    });
  }, [redemptions, statusFilter, searchTerm]);

  const renderChainBadge = (item) => {
    if (isBlockchainConfirmed(item)) {
      return (
        <span className="status-pill active" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <ShieldCheck size={13} /> Đã xác nhận Chain
        </span>
      );
    }
    return (
      <span className="status-pill inactive" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <Clock size={13} /> Chờ xác nhận Chain
      </span>
    );
  };

  const renderDeliveryBadge = (status) => {
    const upper = String(status || 'PENDING').toUpperCase();
    if (upper === 'DELIVERED') {
      return <span className="status-pill active">DELIVERED</span>;
    }
    if (upper === 'CONFIRMED' || upper === 'READY') {
      return <span className="status-pill active">{upper}</span>;
    }
    return <span className="status-pill inactive">{upper}</span>;
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Redemptions & Deliveries</h2>
          <p className="page-subtext">
            Kiểm tra mã đổi quà của khách, đối chiếu xác nhận blockchain và bàn giao quà thưởng.
          </p>
        </div>
      </div>

      {/* Khung tra cứu nhanh theo redemptionCode */}
      <div
        className="white-card"
        style={{
          marginBottom: '24px',
          borderColor: '#d49b35',
          backgroundColor: '#fffdf9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Gift size={18} color="#8c5a32" />
          <h3 className="card-section-title" style={{ margin: 0 }}>
            Tra cứu nhanh mã đổi quà (redemptionCode)
          </h3>
        </div>

        <form
          onSubmit={handleLookupCode}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', maxWidth: '560px' }}
        >
          <input
            type="text"
            className="form-control"
            style={{ flex: 1, minWidth: '220px', fontFamily: 'monospace' }}
            placeholder="Nhập mã đổi quà (VD: RDM-2026-001)..."
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
          />
          <button type="submit" className="btn-gold" disabled={lookupLoading}>
            <Search size={16} />
            {lookupLoading ? 'Đang kiểm tra...' : 'Kiểm tra mã'}
          </button>
        </form>

        {lookupResult && (
          <div
            style={{
              marginTop: '16px',
              padding: '14px 16px',
              borderRadius: '10px',
              backgroundColor: '#ffffff',
              border: '1px solid #e6dccf',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
            }}
          >
            <div style={{ fontSize: '13px', lineHeight: 1.65 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ fontFamily: 'monospace', fontSize: '15px' }}>
                  {lookupResult.redemptionCode}
                </strong>
                {renderDeliveryBadge(lookupResult.status)}
                {renderChainBadge(lookupResult)}
              </div>
              <div>
                <strong>Quà tặng:</strong>{' '}
                {lookupResult.rewardName || lookupResult.productName || 'Quà đổi điểm'} —{' '}
                <strong style={{ color: '#8c5a32' }}>
                  {lookupResult.pointsUsed ?? lookupResult.points ?? 0} điểm
                </strong>
              </div>
              <div>
                <strong>Khách hàng:</strong>{' '}
                {lookupResult.customerName || lookupResult.customerPhone || 'Thành viên'}
              </div>
            </div>

            {lookupResult.status !== 'DELIVERED' && (
              <button
                type="button"
                className="btn-gold"
                disabled={
                  !canDeliver(lookupResult) ||
                  deliveringId === (lookupResult.redemptionId ?? lookupResult.id)
                }
                onClick={() => handleDeliverReward(lookupResult)}
                title={
                  canDeliver(lookupResult)
                    ? 'Xác nhận đã giao quà cho khách'
                    : 'Cần giao dịch xác nhận trên blockchain trước khi giao quà'
                }
              >
                <PackageCheck size={16} />
                {deliveringId === (lookupResult.redemptionId ?? lookupResult.id)
                  ? 'Đang giao...'
                  : 'Xác nhận giao quà (DELIVERED)'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bảng danh sách đổi quà */}
      <div className="white-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '18px',
          }}
        >
          <h3 className="card-section-title" style={{ margin: 0 }}>
            Danh sách yêu cầu đổi quà
          </h3>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '260px' }}>
              <Search
                size={15}
                color="#8c7a6b"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '36px' }}
                placeholder="Tìm mã code, quà, khách..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: '180px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="DELIVERED">DELIVERED</option>
            </select>
          </div>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Mã đổi quà</th>
              <th>Quà tặng</th>
              <th>Khách hàng</th>
              <th>Điểm trừ</th>
              <th>Blockchain</th>
              <th>Giao quà</th>
              <th>Thời gian</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách đổi quà...
                </td>
              </tr>
            ) : filteredRedemptions.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không có yêu cầu đổi quà nào.
                </td>
              </tr>
            ) : (
              filteredRedemptions.map((item) => {
                const id = item.redemptionId ?? item.id;
                const isDelivered = String(item.status || '').toUpperCase() === 'DELIVERED';
                const readyToDeliver = canDeliver(item);

                return (
                  <tr key={id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                      {item.redemptionCode || `#${id}`}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {item.rewardName || item.productName || 'Quà đổi điểm'}
                    </td>
                    <td>
                      <div>{item.customerName || 'Thành viên'}</div>
                      {item.customerPhone && (
                        <div style={{ fontSize: '12px', color: '#8c7a6b' }}>{item.customerPhone}</div>
                      )}
                    </td>
                    <td style={{ fontWeight: 700, color: '#8c5a32' }}>
                      -{item.pointsUsed ?? item.points ?? 0} điểm
                    </td>
                    <td>{renderChainBadge(item)}</td>
                    <td>{renderDeliveryBadge(item.status)}</td>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => setSelectedItem(item)}
                          title="Xem chi tiết"
                        >
                          <Eye size={15} />
                        </button>

                        {!isDelivered && (
                          <button
                            type="button"
                            className="btn-gold"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            disabled={!readyToDeliver || deliveringId === id}
                            onClick={() => handleDeliverReward(item)}
                            title={
                              readyToDeliver
                                ? 'Xác nhận đã giao quà'
                                : 'Chờ giao dịch xác nhận trên blockchain'
                            }
                          >
                            <CheckCircle2 size={14} />
                            {deliveringId === id ? 'Đang giao...' : 'Giao quà'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal chi tiết đổi quà */}
      {selectedItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(38, 23, 16, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
          }}
        >
          <div className="white-card" style={{ width: '100%', maxWidth: '480px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px',
              }}
            >
              <h3 className="card-section-title" style={{ margin: 0 }}>
                Chi tiết đổi quà — {selectedItem.redemptionCode || `#${selectedItem.redemptionId ?? selectedItem.id}`}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e5d54' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: '#4a3f3a', marginBottom: '16px', lineHeight: 1.7 }}>
              <div>
                <strong>Quà tặng:</strong> {selectedItem.rewardName || selectedItem.productName || 'Quà đổi điểm'}
              </div>
              <div>
                <strong>Điểm đã dùng:</strong> -{selectedItem.pointsUsed ?? selectedItem.points ?? 0} điểm
              </div>
              <div>
                <strong>Khách hàng:</strong> {selectedItem.customerName || 'Thành viên'}{' '}
                {selectedItem.customerPhone ? `(${selectedItem.customerPhone})` : ''}
              </div>
              <div>
                <strong>Trạng thái giao quà:</strong> {selectedItem.status || 'PENDING'}
              </div>
              <div>
                <strong>Xác nhận blockchain:</strong>{' '}
                {isBlockchainConfirmed(selectedItem) ? 'Đã xác nhận' : 'Chưa xác nhận'}
              </div>
              {selectedItem.txHash && (
                <div style={{ wordBreak: 'break-all' }}>
                  <strong>Tx Hash:</strong> {selectedItem.txHash}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              {String(selectedItem.status || '').toUpperCase() !== 'DELIVERED' && (
                <button
                  type="button"
                  className="btn-gold"
                  disabled={!canDeliver(selectedItem)}
                  onClick={() => handleDeliverReward(selectedItem)}
                >
                  Xác nhận giao quà (DELIVERED)
                </button>
              )}
              <button
                type="button"
                className="btn-outline"
                onClick={() => setSelectedItem(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}