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

const BACKEND_URL = 'http://localhost:5000';
const STORAGE_KEY = 'staff_redemption_delivery_history_v1';
const itemsPerPage = 5;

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

function getImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) return trimmed;

  const normalized = trimmed.replace(/\\/g, '/');
  if (normalized.includes('/uploads/')) {
    return `${BACKEND_URL}${normalized.substring(normalized.indexOf('/uploads/'))}`;
  }
  if (/^https?:\/\//i.test(normalized)) return normalized;
  return `${BACKEND_URL}${normalized.startsWith('/') ? '' : '/'}${normalized}`;
}

function unwrapRedemptionPayload(res) {
  const root = res?.data?.data ?? res?.data ?? res;
  if (!root || typeof root !== 'object') return null;
  if (root.redemption && typeof root.redemption === 'object') {
    return {
      ...root.redemption,
      reward: root.redemption.reward || root.reward || null,
      imageUrl:
        root.redemption.imageUrl ||
        root.redemption.rewardImage ||
        root.imageUrl ||
        root.reward?.imageUrl ||
        '',
    };
  }
  if (root.item && typeof root.item === 'object') {
    return {
      ...root.item,
      reward: root.item.reward || root.reward || null,
    };
  }
  return root;
}

function getRewardName(item) {
  return (
    item?.rewardName ||
    item?.rewardTitle ||
    item?.reward?.rewardName ||
    item?.reward?.name ||
    item?.productName ||
    item?.product?.productName ||
    item?.itemName ||
    'Quà đổi điểm'
  );
}

function getRewardImage(item) {
  if (!item) return '';
  const candidates = [
    item.rewardImage,
    item.rewardImageUrl,
    item.imageUrl,
    item.image,
    item.imgUrl,
    item.thumbnail,
    item.reward?.imageUrl,
    item.reward?.rewardImage,
    item.reward?.image,
    item.reward?.imgUrl,
    item.reward?.thumbnail,
    item.product?.imageUrl,
    item.product?.image,
    item.redemption?.imageUrl,
    item.redemption?.rewardImage,
    item.redemption?.reward?.imageUrl,
  ];
  return candidates.find((u) => typeof u === 'string' && u.trim() !== '') || '';
}

function getCustomerName(item) {
  return (
    item?.customerName ||
    item?.fullName ||
    item?.customer?.fullName ||
    item?.customer?.name ||
    item?.user?.fullName ||
    item?.customerPhone ||
    item?.phone ||
    'Khách hàng'
  );
}

function getPointsValue(item) {
  const src = item?.redemption && typeof item.redemption === 'object' ? item.redemption : item;
  const val = Number(
    src?.pointsUsed ??
      src?.pointUsed ??
      src?.pointsSpent ??
      src?.pointSpent ??
      src?.usedPoints ??
      src?.pointCost ??
      src?.requiredPoints ??
      src?.points ??
      src?.point ??
      src?.totalPoint ??
      item?.pointsUsed ??
      item?.points ??
      item?.point ??
      0
  );
  return Number.isFinite(val) ? Math.abs(val) : 0;
}

function isDeliveredStatus(item) {
  const status = String(item?.status || item?.deliveryStatus || '').toUpperCase();
  return status === 'DELIVERED' || Boolean(item?.deliveredAt);
}

function loadSavedHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function RewardImageBox({ item, size = 42, fullWidth = false }) {
  const [broken, setBroken] = useState(false);
  const name = getRewardName(item);
  const imgSrc = getImageUrl(getRewardImage(item));

  useEffect(() => {
    setBroken(false);
  }, [imgSrc]);

  if (imgSrc && !broken) {
    return (
      <img
        src={imgSrc}
        alt={name}
        onError={() => setBroken(true)}
        style={
          fullWidth
            ? {
                width: '100%',
                maxHeight: '170px',
                borderRadius: '10px',
                objectFit: 'cover',
                border: '1px solid #e6dccf',
                display: 'block',
              }
            : {
                width: `${size}px`,
                height: `${size}px`,
                borderRadius: '8px',
                objectFit: 'cover',
                border: '1px solid #e6dccf',
                flexShrink: 0,
                display: 'block',
              }
        }
      />
    );
  }

  return (
    <div
      style={
        fullWidth
          ? {
              height: '110px',
              borderRadius: '10px',
              backgroundColor: '#f5efe6',
              border: '1px solid #e6dccf',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#8c5a32',
              fontSize: '13px',
              gap: '6px',
            }
          : {
              width: `${size}px`,
              height: `${size}px`,
              borderRadius: '8px',
              backgroundColor: '#f5efe6',
              border: '1px solid #e6dccf',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#8c5a32',
              flexShrink: 0,
            }
      }
      title={imgSrc ? `Không tải được ảnh: ${imgSrc}` : 'Chưa có ảnh quà'}
    >
      <Gift size={18} />
      {fullWidth && <span>{imgSrc ? 'Không tải được ảnh quà' : 'Chưa có ảnh quà'}</span>}
    </div>
  );
}

export default function StaffRedemptionsPage() {
  const [redemptions, setRedemptions] = useState(() => loadSavedHistory());

  const [codeInput, setCodeInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [deliveryFilter, setDeliveryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deliveringId, setDeliveringId] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(redemptions));
    } catch {
      // bỏ qua lỗi quota lưu trữ
    }
  }, [redemptions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [deliveryFilter, searchTerm]);

  const upsertRedemption = (target) => {
    if (!target) return;
    const id = target.redemptionId ?? target.id;
    const code = target.redemptionCode;

    setRedemptions((prev) => {
      const idx = prev.findIndex(
        (r) =>
          (id !== undefined && id !== null && (r.redemptionId ?? r.id) === id) ||
          (code && r.redemptionCode === code)
      );
      if (idx > -1) {
        const next = [...prev];
        const mergedReward = {
          ...(next[idx].reward && typeof next[idx].reward === 'object' ? next[idx].reward : {}),
          ...(target.reward && typeof target.reward === 'object' ? target.reward : {}),
        };
        next[idx] = {
          ...next[idx],
          ...target,
          ...(Object.keys(mergedReward).length > 0 ? { reward: mergedReward } : {}),
        };
        return next;
      }
      return [target, ...prev];
    });
  };

  const handleLookupCode = async (e) => {
    e.preventDefault();
    const cleanCode = codeInput.trim();
    if (!cleanCode) {
      toast.error('Vui lòng nhập mã đổi quà');
      return;
    }

    setLookupLoading(true);
    try {
      const res = await redemptionApi.getByCode(cleanCode);
      const found = unwrapRedemptionPayload(res);
      if (!found || (!found.redemptionCode && !found.redemptionId && !found.id)) {
        setLookupResult(null);
        toast.error('Không tìm thấy mã đổi quà này');
      } else {
        setLookupResult(found);
        upsertRedemption(found);
        setCurrentPage(1);
      }
    } catch (err) {
      setLookupResult(null);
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
    if (isDeliveredStatus(item)) return false;
    const status = String(item?.status || '').toUpperCase();
    return (
      isBlockchainConfirmed(item) ||
      status === 'CONFIRMED' ||
      status === 'READY' ||
      status === 'PENDING'
    );
  };

  const handleDeliverReward = async (item) => {
    const id = item.redemptionId ?? item.id;
    if (!id) return;

    setDeliveringId(id);
    try {
      await redemptionApi.confirmDelivery(id);
      toast.success(`Đã xác nhận giao quà cho mã ${item.redemptionCode || `#${id}`}`);

      const updatedItem = {
        ...item,
        status: 'DELIVERED',
        deliveredAt: new Date().toISOString(),
      };
      upsertRedemption(updatedItem);

      if (lookupResult && (lookupResult.redemptionId ?? lookupResult.id) === id) {
        setLookupResult(updatedItem);
      }
      if (selectedItem && (selectedItem.redemptionId ?? selectedItem.id) === id) {
        setSelectedItem(updatedItem);
      }
    } catch (err) {
      toast.error(getErrMsg(err, 'Xác nhận giao quà thất bại!'));
    } finally {
      setDeliveringId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return redemptions.filter((item) => {
      const delivered = isDeliveredStatus(item);
      if (deliveryFilter === 'DELIVERED' && !delivered) return false;
      if (deliveryFilter === 'NOT_DELIVERED' && delivered) return false;

      if (!q) return true;
      const codeStr = String(item.redemptionCode || '').toLowerCase();
      const rewardStr = String(getRewardName(item)).toLowerCase();
      const customerStr = String(getCustomerName(item)).toLowerCase();
      const phoneStr = String(item.customerPhone || item.phone || '').toLowerCase();
      return (
        codeStr.includes(q) ||
        rewardStr.includes(q) ||
        customerStr.includes(q) ||
        phoneStr.includes(q)
      );
    });
  }, [redemptions, deliveryFilter, searchTerm]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRedemptions = filtered.slice(startIndex, startIndex + itemsPerPage);

  const renderDeliveryStatus = (item) => {
    if (isDeliveredStatus(item)) {
      return <span className="status-pill active">Đã giao</span>;
    }
    return <span className="status-pill inactive">Chưa giao</span>;
  };

  return (
    <div>
      {/* Tra cứu mã đổi quà */}
      <div
        className="white-card"
        style={{
          marginBottom: '20px',
          borderColor: '#d49b35',
          backgroundColor: '#fffdf9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Gift size={18} color="#8c5a32" />
          <h3 className="card-section-title" style={{ margin: 0 }}>
            Tra cứu mã đổi quà & giao quà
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
            placeholder="Nhập mã đổi quà của khách (VD: RDM-2026-001)..."
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
          />
          <button type="submit" className="btn-gold" disabled={lookupLoading}>
            <Search size={16} />
            {lookupLoading ? 'Đang tìm...' : 'Tìm mã'}
          </button>
        </form>

        {lookupResult && (
          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <RewardImageBox item={lookupResult} size={52} />

              <div style={{ fontSize: '13px', lineHeight: 1.65 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
                    {lookupResult.redemptionCode || `#${lookupResult.redemptionId ?? lookupResult.id}`}
                  </strong>
                  {renderDeliveryStatus(lookupResult)}
                </div>
                <div>
                  <strong>Tên quà:</strong> {getRewardName(lookupResult)}
                </div>
                <div>
                  <strong>Khách:</strong> {getCustomerName(lookupResult)} ·{' '}
                  <strong style={{ color: '#8c5a32' }}>-{getPointsValue(lookupResult)} điểm</strong>
                </div>
              </div>
            </div>

            {!isDeliveredStatus(lookupResult) && (
              <button
                type="button"
                className="btn-gold"
                disabled={
                  !canDeliver(lookupResult) ||
                  deliveringId === (lookupResult.redemptionId ?? lookupResult.id)
                }
                onClick={() => handleDeliverReward(lookupResult)}
              >
                <PackageCheck size={16} />
                {deliveringId === (lookupResult.redemptionId ?? lookupResult.id)
                  ? 'Đang xác nhận...'
                  : 'Confirm đã giao'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lịch sử giao quà */}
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
            Lịch sử giao quà
          </h3>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '250px' }}>
              <Search
                size={15}
                color="#8c7a6b"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '36px' }}
                placeholder="Tìm mã, tên khách, quà..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: '170px' }}
              value={deliveryFilter}
              onChange={(e) => setDeliveryFilter(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="NOT_DELIVERED">Chưa giao</option>
              <option value="DELIVERED">Đã giao</option>
            </select>
          </div>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Mã</th>
              <th>Tên khách</th>
              <th>Hình ảnh</th>
              <th>Tên quà</th>
              <th>Điểm</th>
              <th>Trạng thái</th>
              <th>Confirm đã giao</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRedemptions.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Nhập mã đổi quà ở ô trên để tra cứu thông tin và xác nhận giao quà.
                </td>
              </tr>
            ) : (
              paginatedRedemptions.map((item, idx) => {
                const id = item.redemptionId ?? item.id ?? `${startIndex}-${idx}`;
                const delivered = isDeliveredStatus(item);
                const ready = canDeliver(item);

                return (
                  <tr key={id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                      {item.redemptionCode || `#${item.redemptionId ?? item.id ?? startIndex + idx + 1}`}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{getCustomerName(item)}</div>
                      {(item.customerPhone || item.phone) && (
                        <div style={{ fontSize: '12px', color: '#8c7a6b' }}>
                          {item.customerPhone || item.phone}
                        </div>
                      )}
                    </td>
                    <td>
                      <RewardImageBox item={item} size={42} />
                    </td>
                    <td style={{ fontWeight: 600, color: '#261710' }}>{getRewardName(item)}</td>
                    <td style={{ fontWeight: 700, color: '#8c5a32' }}>
                      -{getPointsValue(item)} điểm
                    </td>
                    <td>{renderDeliveryStatus(item)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {delivered ? (
                          <span
                            style={{
                              fontSize: '12px',
                              color: '#2e6f40',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <CheckCircle2 size={15} /> Đã xác nhận
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn-gold"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            disabled={!ready || deliveringId === (item.redemptionId ?? item.id)}
                            onClick={() => handleDeliverReward(item)}
                          >
                            <PackageCheck size={14} />
                            {deliveringId === (item.redemptionId ?? item.id)
                              ? 'Đang giao...'
                              : 'Confirm đã giao'}
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '6px 9px' }}
                          onClick={() => setSelectedItem(item)}
                          title="Xem chi tiết"
                        >
                          <Eye size={14} />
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
              <strong>{filtered.length}</strong> phiếu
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

      {/* Modal chi tiết */}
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
                Chi tiết giao quà —{' '}
                {selectedItem.redemptionCode || `#${selectedItem.redemptionId ?? selectedItem.id}`}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e5d54' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#8c7a6b', marginBottom: '6px' }}>
                Hình ảnh quà
              </div>
              <RewardImageBox item={selectedItem} fullWidth />
            </div>

            <div style={{ fontSize: '13px', color: '#4a3f3a', marginBottom: '16px', lineHeight: 1.7 }}>
              <div>
                <strong>Tên quà:</strong> {getRewardName(selectedItem)}
              </div>
              <div>
                <strong>Mã:</strong>{' '}
                {selectedItem.redemptionCode || `#${selectedItem.redemptionId ?? selectedItem.id}`}
              </div>
              <div>
                <strong>Tên khách:</strong> {getCustomerName(selectedItem)}
              </div>
              <div>
                <strong>Điểm:</strong> -{getPointsValue(selectedItem)} điểm
              </div>
              <div>
                <strong>Trạng thái giao quà:</strong>{' '}
                {isDeliveredStatus(selectedItem) ? 'Đã giao' : 'Chưa giao'}
              </div>
              <div>
                <strong>Thời gian tạo:</strong> {formatDateTime(selectedItem.createdAt)}
              </div>
              {selectedItem.deliveredAt && (
                <div>
                  <strong>Thời gian giao:</strong> {formatDateTime(selectedItem.deliveredAt)}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <strong>Blockchain:</strong>
                {isBlockchainConfirmed(selectedItem) ? (
                  <span style={{ color: '#2e6f40', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={14} /> Đã xác nhận
                  </span>
                ) : (
                  <span style={{ color: '#8c7a6b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} /> Chờ xác nhận
                  </span>
                )}
              </div>
              {selectedItem.txHash && (
                <div style={{ wordBreak: 'break-all' }}>
                  <strong>Tx Hash:</strong> {selectedItem.txHash}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              {!isDeliveredStatus(selectedItem) && (
                <button
                  type="button"
                  className="btn-gold"
                  disabled={!canDeliver(selectedItem)}
                  onClick={() => handleDeliverReward(selectedItem)}
                >
                  Confirm đã giao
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