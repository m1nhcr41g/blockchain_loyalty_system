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
  List,
} from 'lucide-react';
import toast from 'react-hot-toast';
import redemptionApi from '../../api/redemptionApi.js';
import rewardApi from '../../api/rewardApi.js';
import '../admin/ProductPages.css';
import './StaffRedemptionsPage.css';

const BACKEND_URL = 'http://localhost:5000';
const itemsPerPage = 5;

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const cleaned = typeof dateStr === 'string' ? dateStr.replace(/Z$/i, '') : dateStr;
  const d = new Date(cleaned);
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
        className={`sr-img ${fullWidth ? 'full' : ''}`}
        style={fullWidth ? undefined : { width: `${size}px`, height: `${size}px` }}
      />
    );
  }

  return (
    <div
      className={`sr-img-placeholder ${fullWidth ? 'full' : ''}`}
      style={fullWidth ? undefined : { width: `${size}px`, height: `${size}px` }}
      title={imgSrc ? `Không tải được ảnh: ${imgSrc}` : 'Chưa có ảnh quà'}
    >
      <Gift size={18} />
      {fullWidth && <span>{imgSrc ? 'Không tải được ảnh quà' : 'Chưa có ảnh quà'}</span>}
    </div>
  );
}

export default function StaffRedemptionsPage() {
  const [activeTab, setActiveTab] = useState('DELIVERY'); // 'DELIVERY' | 'CATALOG'
  const [redemptions, setRedemptions] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [codeInput, setCodeInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [deliveryFilter, setDeliveryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deliveringId, setDeliveringId] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  // State cho tab Danh sách quà (chỉ xem)
  const [rewardsCatalog, setRewardsCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');

  const fetchAllRedemptions = async () => {
    setLoadingList(true);
    try {
      const res = await redemptionApi.getAll();
      const raw = res?.data?.data ?? res?.data ?? res;
      const list = Array.isArray(raw)
        ? raw
        : raw?.redemptions || raw?.items || raw?.rows || [];
      setRedemptions(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error(getErrMsg(err, 'Không tải được danh sách đơn đổi quà'));
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchAllRedemptions();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [deliveryFilter, searchTerm]);

  useEffect(() => {
    if (activeTab !== 'CATALOG' || rewardsCatalog.length > 0) return;

    const loadRewards = async () => {
      setLoadingCatalog(true);
      try {
        const res =
          typeof rewardApi.getPublicAll === 'function'
            ? await rewardApi.getPublicAll()
            : await rewardApi.getAll();
        const raw = res?.data?.data ?? res?.data;
        const list = Array.isArray(raw)
          ? raw
          : raw?.rewards || raw?.items || raw?.rows || [];
        setRewardsCatalog(list);
      } catch (err) {
        toast.error(getErrMsg(err, 'Không tải được danh sách quà tặng'));
      } finally {
        setLoadingCatalog(false);
      }
    };

    loadRewards();
  }, [activeTab, rewardsCatalog.length]);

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

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return rewardsCatalog;
    return rewardsCatalog.filter((r) =>
      String(getRewardName(r)).toLowerCase().includes(q)
    );
  }, [rewardsCatalog, catalogSearch]);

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
      {/* Chuyển tab */}
      <div className="sr-tabs">
        <button
          type="button"
          className={`${activeTab === 'DELIVERY' ? 'btn-gold' : 'btn-outline'} sr-tab-btn`}
          onClick={() => setActiveTab('DELIVERY')}
        >
          <PackageCheck size={15} />
          Tra cứu & Giao quà
        </button>
        <button
          type="button"
          className={`${activeTab === 'CATALOG' ? 'btn-gold' : 'btn-outline'} sr-tab-btn`}
          onClick={() => setActiveTab('CATALOG')}
        >
          <List size={15} />
          Danh sách quà tặng
        </button>
      </div>

      {activeTab === 'DELIVERY' ? (
        <>
          {/* Tra cứu mã đổi quà */}
          <div className="white-card sr-lookup-card">
            <div className="sr-section-head">
              <Gift size={18} color="#8c5a32" />
              <h3 className="card-section-title sr-title-no-margin">
                Tra cứu mã đổi quà & giao quà
              </h3>
            </div>

            <form onSubmit={handleLookupCode} className="sr-lookup-form">
              <input
                type="text"
                className="form-control sr-lookup-input"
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
              <div className="sr-lookup-result">
                <div className="sr-lookup-info-wrap">
                  <RewardImageBox item={lookupResult} size={52} />

                  <div className="sr-lookup-details">
                    <div className="sr-lookup-code-row">
                      <strong className="sr-code-strong">
                        {lookupResult.redemptionCode ||
                          `#${lookupResult.redemptionId ?? lookupResult.id}`}
                      </strong>
                      {renderDeliveryStatus(lookupResult)}
                    </div>
                    <div>
                      <strong>Tên quà:</strong> {getRewardName(lookupResult)}
                    </div>
                    <div>
                      <strong>Khách:</strong> {getCustomerName(lookupResult)} ·{' '}
                      <strong className="sr-points-accent">
                        -{getPointsValue(lookupResult)} điểm
                      </strong>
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
            <div className="sr-card-header">
              <h3 className="card-section-title sr-title-no-margin">Lịch sử giao quà</h3>

              <div className="sr-filter-group">
                <div className="sr-search-box">
                  <Search size={15} color="#8c7a6b" className="sr-search-icon" />
                  <input
                    type="text"
                    className="form-control sr-search-input"
                    placeholder="Tìm mã, tên khách, quà..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <select
                  className="form-control sr-status-select"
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
                {loadingList ? (
                  <tr>
                    <td colSpan="7" className="sr-empty-cell">
                      Đang tải danh sách đơn đổi quà từ hệ thống...
                    </td>
                  </tr>
                ) : paginatedRedemptions.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="sr-empty-cell">
                      Chưa có đơn đổi quà nào.
                    </td>
                  </tr>
                ) : (
                  paginatedRedemptions.map((item, idx) => {
                    const id = item.redemptionId ?? item.id ?? `${startIndex}-${idx}`;
                    const delivered = isDeliveredStatus(item);
                    const ready = canDeliver(item);

                    return (
                      <tr key={id}>
                        <td className="sr-code-cell">
                          {item.redemptionCode ||
                            `#${item.redemptionId ?? item.id ?? startIndex + idx + 1}`}
                        </td>
                        <td>
                          <div className="sr-customer-name">{getCustomerName(item)}</div>
                          {(item.customerPhone || item.phone) && (
                            <div className="sr-customer-phone">
                              {item.customerPhone || item.phone}
                            </div>
                          )}
                        </td>
                        <td>
                          <RewardImageBox item={item} size={42} />
                        </td>
                        <td className="sr-reward-name-cell">{getRewardName(item)}</td>
                        <td className="sr-points-cell">-{getPointsValue(item)} điểm</td>
                        <td>{renderDeliveryStatus(item)}</td>
                        <td>
                          <div className="sr-action-group">
                            {delivered ? (
                              <span className="sr-delivered-badge">
                                <CheckCircle2 size={15} /> Đã xác nhận
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn-gold sr-deliver-btn"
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
                              className="btn-outline sr-view-btn"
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
              <div className="sr-pagination">
                <div>
                  Hiển thị <strong>{startIndex + 1}</strong> -{' '}
                  <strong>{Math.min(startIndex + itemsPerPage, filtered.length)}</strong> trên tổng{' '}
                  <strong>{filtered.length}</strong> phiếu
                </div>

                <div className="sr-page-btns">
                  <button
                    className="btn-outline sr-page-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => prev - 1)}
                  >
                    Trước
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                    <button
                      key={page}
                      className={`${currentPage === page ? 'btn-gold' : 'btn-outline'} sr-page-btn`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    className="btn-outline sr-page-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => prev + 1)}
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        /* TAB DANH SÁCH QUÀ TẶNG (CHỈ XEM) */
        <div className="white-card">
          <div className="sr-card-header">
            <h3 className="card-section-title sr-title-no-margin">
              Danh sách quà tặng (Chỉ xem)
            </h3>

            <div className="sr-search-box">
              <Search size={15} color="#8c7a6b" className="sr-search-icon" />
              <input
                type="text"
                className="form-control sr-search-input"
                placeholder="Tìm tên quà..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
              />
            </div>
          </div>

          {loadingCatalog ? (
            <div className="sr-empty-cell">Đang tải danh sách quà tặng...</div>
          ) : filteredCatalog.length === 0 ? (
            <div className="sr-empty-cell">Không tìm thấy quà tặng nào.</div>
          ) : (
            <div className="sr-catalog-grid">
              {filteredCatalog.map((reward) => {
                const imgSrc = getImageUrl(getRewardImage(reward));
                const stock = Number(reward.quantity ?? reward.stock ?? 0);
                const points = getPointsValue(reward);

                return (
                  <div key={reward.rewardId ?? reward.id} className="sr-reward-card">
                    <div className="sr-reward-card-img-wrap">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={getRewardName(reward)}
                          className="sr-reward-card-img"
                        />
                      ) : (
                        <div className="sr-reward-card-placeholder">
                          <Gift size={26} />
                        </div>
                      )}
                    </div>

                    <div className="sr-reward-card-title">{getRewardName(reward)}</div>

                    {reward.description && (
                      <div className="sr-reward-card-desc">{reward.description}</div>
                    )}

                    <div className="sr-reward-card-footer">
                      <span className="sr-reward-card-points">{points} điểm</span>
                      <span className={`sr-reward-card-stock ${stock <= 0 ? 'out' : ''}`}>
                        {stock > 0 ? `Còn: ${stock}` : 'Hết quà'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal chi tiết */}
      {selectedItem && (
        <div className="sr-modal-overlay">
          <div className="white-card sr-modal-card">
            <div className="sr-modal-header">
              <h3 className="card-section-title sr-title-no-margin">
                Chi tiết giao quà —{' '}
                {selectedItem.redemptionCode ||
                  `#${selectedItem.redemptionId ?? selectedItem.id}`}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="sr-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="sr-modal-img-block">
              <div className="sr-modal-img-label">Hình ảnh quà</div>
              <RewardImageBox item={selectedItem} fullWidth />
            </div>

            <div className="sr-modal-body">
              <div>
                <strong>Tên quà:</strong> {getRewardName(selectedItem)}
              </div>
              <div>
                <strong>Mã:</strong>{' '}
                {selectedItem.redemptionCode ||
                  `#${selectedItem.redemptionId ?? selectedItem.id}`}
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
                <strong>Thời gian tạo:</strong>{' '}
                {formatDateTime(selectedItem.redeemDate || selectedItem.createdAt)}
              </div>
              {selectedItem.deliveredAt && (
                <div>
                  <strong>Thời gian giao:</strong> {formatDateTime(selectedItem.deliveredAt)}
                </div>
              )}
              <div className="sr-chain-row">
                <strong>Blockchain:</strong>
                {isBlockchainConfirmed(selectedItem) ? (
                  <span className="sr-chain-confirmed">
                    <ShieldCheck size={14} /> Đã xác nhận
                  </span>
                ) : (
                  <span className="sr-chain-pending">
                    <Clock size={14} /> Chờ xác nhận
                  </span>
                )}
              </div>
              {selectedItem.txHash && (
                <div className="sr-txhash">
                  <strong>Tx Hash:</strong> {selectedItem.txHash}
                </div>
              )}
            </div>

            <div className="sr-modal-footer">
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