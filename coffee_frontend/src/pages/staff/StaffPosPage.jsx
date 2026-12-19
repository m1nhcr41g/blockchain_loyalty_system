import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Coffee,
  UserCheck,
  Coins,
  Receipt,
  CheckCircle2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import productApi from '../../api/productApi';
import pointRuleApi from '../../api/pointRuleApi';
import promotionApi from '../../api/promotionApi';
import invoiceApi from '../../api/invoiceApi';
import '../admin/ProductPages.css';
import './StaffPosPage.css';

const BACKEND_URL = 'http://localhost:5000';

function formatVND(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 đ';
  return `${new Intl.NumberFormat('vi-VN').format(num)} đ`;
}

function normalizeCustomerLookup(rawRes) {
  const payload = rawRes?.data?.data ?? rawRes?.data ?? rawRes;
  const candidate =
    payload?.customer ||
    payload?.user ||
    (Array.isArray(payload) ? payload[0] : payload);

  if (!candidate || typeof candidate !== 'object') return null;

  const customerId =
    candidate.customerId ??
    candidate.CustomerId ??
    candidate.userId ??
    candidate.UserId ??
    candidate.id ??
    null;

  const fullName =
    candidate.fullName ||
    candidate.FullName ||
    candidate.customerName ||
    candidate.CustomerName ||
    candidate.name ||
    'Khách hàng';

  const phone =
    candidate.phone ||
    candidate.Phone ||
    candidate.phoneNumber ||
    candidate.PhoneNumber ||
    '';

  const currentPoints = Number(
    candidate.totalPoint ??
      candidate.TotalPoint ??
      candidate.pointBalance ??
      candidate.PointBalance ??
      candidate.points ??
      candidate.Points ??
      candidate.currentPoints ??
      candidate.loyaltyPoints ??
      candidate.point ??
      0
  );

  if (!customerId && !phone && !fullName) return null;

  return {
    customerId,
    fullName,
    phone,
    currentPoints: Number.isFinite(currentPoints) ? currentPoints : 0,
  };
}

function extractRuleList(raw) {
  const payload = raw?.data?.data ?? raw?.data ?? raw;
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;

  const list =
    payload.rules ||
    payload.pointRules ||
    payload.items ||
    payload.rows ||
    payload.data;

  if (Array.isArray(list)) return list;
  if (typeof payload === 'object' && payload.pointRate !== undefined) {
    return [payload];
  }
  return [];
}

function pickActiveRule(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const now = Date.now();

  const validActive = list
    .filter((r) => {
      const isActive = String(r?.status || '').toUpperCase() === 'ACTIVE';
      const startOk = !r?.startDate || new Date(r.startDate).getTime() <= now;
      const endOk = !r?.endDate || new Date(r.endDate).getTime() >= now;
      return isActive && startOk && endOk;
    })
    .sort((a, b) => new Date(b?.startDate || 0).getTime() - new Date(a?.startDate || 0).getTime());

  if (validActive.length > 0) return validActive[0];

  const anyActive = list.find((r) => String(r?.status || '').toUpperCase() === 'ACTIVE');
  return anyActive || list[0] || null;
}

export default function StaffPosPage() {
  const [products, setProducts] = useState([]);
  const [activeRule, setActiveRule] = useState(null);
  const [activePromotions, setActivePromotions] = useState([]);
  const [inferredRate, setInferredRate] = useState(0);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const [cartItems, setCartItems] = useState([]);
  const [customerPhone, setCustomerPhone] = useState('');
  const [matchedCustomer, setMatchedCustomer] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupMessage, setLookupMessage] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [note, setNote] = useState('');

  const [currentInvoice, setCurrentInvoice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPosData = async () => {
    setLoadingMenu(true);
    try {
      const [prodRes, ruleRes, promoRes] = await Promise.allSettled([
        productApi.getPublicAll(),
        pointRuleApi.getAll('ACTIVE'),
        promotionApi.getPublicAll(),
      ]);

      if (prodRes.status === 'fulfilled') {
        const rawProd = prodRes.value?.data?.data ?? prodRes.value?.data;
        const listProd = Array.isArray(rawProd)
          ? rawProd
          : rawProd?.products || rawProd?.items || rawProd?.rows || [];
        setProducts(listProd.filter((p) => !p.status || p.status === 'ACTIVE'));
      }

      if (ruleRes.status === 'fulfilled') {
        let listRule = extractRuleList(ruleRes.value);
        if (listRule.length === 0 && typeof pointRuleApi.getAll === 'function') {
          const fallbackRes = await pointRuleApi.getAll().catch(() => null);
          if (fallbackRes) listRule = extractRuleList(fallbackRes);
        }
        setActiveRule(pickActiveRule(listRule));
      }

      if (promoRes.status === 'fulfilled') {
        const rawPromo = promoRes.value?.data?.data ?? promoRes.value?.data;
        const listPromo = Array.isArray(rawPromo)
          ? rawPromo
          : rawPromo?.promotions || rawPromo?.items || rawPromo?.rows || [];
        const now = Date.now();
        const validPromos = listPromo.filter((p) => {
          const isActive = String(p?.status || '').toUpperCase() === 'ACTIVE';
          const isBonus = String(p?.promotionType || '').toLowerCase() === 'bonus_point';
          const startOk = !p?.startDate || new Date(p.startDate).getTime() <= now;
          const endOk = !p?.endDate || new Date(p.endDate).getTime() >= now;
          return isActive && isBonus && startOk && endOk;
        });
        setActivePromotions(validPromos);
      }
    } catch {
      toast.error('Không tải được dữ liệu quầy POS');
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    loadPosData();
  }, []);

  const getProductBonusPoints = (productId) => {
    return activePromotions
      .filter((p) => String(p.productId) === String(productId))
      .reduce((sum, p) => sum + Number(p.bonusPoint ?? p.bonusPoints ?? 0), 0);
  };

  const handleLookupCustomer = async (overridePhone) => {
    const targetPhone = String(overridePhone ?? customerPhone).trim();
    if (!targetPhone) {
      setMatchedCustomer(null);
      setLookupMessage('');
      return;
    }

    setLookupLoading(true);
    setLookupMessage('');
    try {
      const res = await invoiceApi.lookupCustomerByPhone(targetPhone);
      const found = normalizeCustomerLookup(res);
      if (found) {
        setMatchedCustomer(found);
        setLookupMessage('');
      } else {
        setMatchedCustomer(null);
        setLookupMessage('Không tìm thấy khách hàng theo SĐT này (vẫn tạo hóa đơn khách lẻ được).');
      }
    } catch (err) {
      setMatchedCustomer(null);
      setLookupMessage(
        err?.response?.data?.message ||
          'Không tìm thấy khách hàng theo SĐT này (vẫn tạo hóa đơn bình thường).'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const handlePhoneChange = (val) => {
    setCustomerPhone(val);
    setLookupMessage('');
    if (matchedCustomer && val.trim() !== String(matchedCustomer.phone || '').trim()) {
      setMatchedCustomer(null);
    }
  };

  const handleClearCustomer = () => {
    setCustomerPhone('');
    setMatchedCustomer(null);
    setLookupMessage('');
  };

  const getImageUrl = (rawUrl) => {
    if (!rawUrl) return '';
    const normalized = rawUrl.replace(/\\/g, '/');
    if (normalized.includes('/uploads/')) {
      return `${BACKEND_URL}${normalized.substring(normalized.indexOf('/uploads/'))}`;
    }
    if (normalized.startsWith('http')) return normalized;
    return `${BACKEND_URL}${normalized.startsWith('/') ? '' : '/'}${normalized}`;
  };

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchName = (p.productName || '')
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase());
      return matchCat && matchName;
    });
  }, [products, selectedCategory, searchTerm]);

  const addToCart = (product) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.productId === product.productId);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.productId,
          productName: product.productName,
          price: Number(product.price || 0),
          bonusPoints: Number(product.bonusPoints ?? product.bonusPoint ?? 0),
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0),
    [cartItems]
  );

  const pointRateDisplay = useMemo(() => {
    const fromRule = Number(activeRule?.pointRate ?? 0);
    if (Number.isFinite(fromRule) && fromRule > 0) return fromRule;
    return Number.isFinite(inferredRate) && inferredRate > 0 ? inferredRate : 0;
  }, [activeRule, inferredRate]);

  const minAmountDisplay = useMemo(() => {
    const minAmt = Number(activeRule?.minimumAmount ?? 0);
    return Number.isFinite(minAmt) && minAmt > 0 ? minAmt : 0;
  }, [activeRule]);

  const estimatedPoints = useMemo(() => {
    const hasCustomer = Boolean(matchedCustomer?.customerId || customerPhone.trim());
    if (!hasCustomer) {
      return { basePoints: 0, bonusPoints: 0, totalPoints: 0, eligible: false };
    }

    const bonusPoints = cartItems.reduce((sum, item) => {
      const productBonus = getProductBonusPoints(item.productId);
      return sum + productBonus * item.quantity;
    }, 0);

    if (pointRateDisplay <= 0) {
      return { basePoints: 0, bonusPoints, totalPoints: bonusPoints, eligible: true };
    }

    const eligible = totalAmount >= minAmountDisplay && totalAmount > 0;
    const basePoints = eligible ? Math.floor(totalAmount / pointRateDisplay) : 0;

    return {
      basePoints,
      bonusPoints,
      totalPoints: basePoints + bonusPoints,
      eligible,
    };
  }, [
    matchedCustomer,
    customerPhone,
    cartItems,
    activePromotions,
    totalAmount,
    pointRateDisplay,
    minAmountDisplay,
  ]);

  const applyPaidResult = (created, paidData) => {
    const paidAmount = Number(paidData?.totalAmount ?? created?.totalAmount ?? totalAmount);
    const earnedPts = Number(paidData?.totalPoint ?? paidData?.blockchainTransaction?.point ?? 0);

    if (paidAmount > 0 && earnedPts > 0) {
      setInferredRate(Math.round(paidAmount / earnedPts));
    }

    if (matchedCustomer && earnedPts > 0) {
      setMatchedCustomer((prev) =>
        prev ? { ...prev, currentPoints: Number(prev.currentPoints || 0) + earnedPts } : prev
      );
    }
  };

  const resetOrder = () => {
    setCartItems([]);
    setCustomerPhone('');
    setMatchedCustomer(null);
    setLookupMessage('');
    setNote('');
    setCurrentInvoice(null);
  };

  const buildInvoicePayload = () => {
    const payload = {
      paymentMethod,
      note: note.trim() || undefined,
      items: cartItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
    };

    if (matchedCustomer?.customerId) {
      payload.customerId = matchedCustomer.customerId;
      payload.customerPhone = matchedCustomer.phone || customerPhone.trim();
    } else if (customerPhone.trim()) {
      payload.customerPhone = customerPhone.trim();
    }

    return payload;
  };

  const handleCreateInvoice = async (markPaidImmediately = false) => {
    if (cartItems.length === 0) {
      toast.error('Vui lòng chọn ít nhất một đồ uống');
      return;
    }

    setSubmitting(true);
    try {
      const res = await invoiceApi.create(buildInvoicePayload());
      let created = res?.data?.data ?? res?.data;
      if (created?.invoice) created = created.invoice;

      const invoiceId = created?.invoiceId ?? created?.id;

      if (markPaidImmediately && invoiceId) {
        const payRes = await invoiceApi.confirmPayment(invoiceId, { paymentMethod });
        let paidData = payRes?.data?.data ?? payRes?.data;
        if (paidData?.invoice) paidData = paidData.invoice;

        setCurrentInvoice({ ...created, ...paidData, status: 'PAID' });
        applyPaidResult(created, paidData);
        toast.success(
          matchedCustomer?.customerId
            ? `Đã tạo & thanh toán hóa đơn! Tích điểm cho ${matchedCustomer.fullName}.`
            : 'Đã tạo hóa đơn và hoàn thành thanh toán!'
        );
      } else {
        setCurrentInvoice({ ...created, status: created?.status || 'UNPAID' });
        toast.success(`Đã tạo hóa đơn #${invoiceId || ''} (UNPAID)`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Thao tác hóa đơn thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayExistingInvoice = async () => {
    const invoiceId = currentInvoice?.invoiceId ?? currentInvoice?.id;
    if (!invoiceId) return;

    setSubmitting(true);
    try {
      const res = await invoiceApi.confirmPayment(invoiceId, { paymentMethod });
      let paidData = res?.data?.data ?? res?.data;
      if (paidData?.invoice) paidData = paidData.invoice;

      setCurrentInvoice({ ...currentInvoice, ...paidData, status: 'PAID' });
      applyPaidResult(currentInvoice, paidData);
      toast.success('Đã xác nhận thanh toán hóa đơn (PAID)!');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Xác nhận thanh toán thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-layout">
      {/* CỘT TRÁI: DANH SÁCH ĐỒ UỐNG */}
      <div className="white-card">
        <div className="pos-menu-header">
          <div className="pos-title-group">
            <Coffee size={20} color="#8c5a32" />
            <h2 className="pos-section-title">Thực đơn đồ uống</h2>
          </div>

          <div className="pos-search-box">
            <Search size={15} color="#8c7a6b" className="pos-search-icon" />
            <input
              type="text"
              className="form-control pos-search-input"
              placeholder="Tìm tên món..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="pos-categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`${selectedCategory === cat ? 'btn-gold' : 'btn-outline'} pos-category-btn`}
            >
              {cat === 'ALL' ? 'Tất cả' : cat}
            </button>
          ))}
        </div>

        {loadingMenu ? (
          <div className="pos-menu-state">Đang tải thực đơn...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="pos-menu-state empty">Không tìm thấy đồ uống phù hợp.</div>
        ) : (
          <div className="pos-product-grid">
            {filteredProducts.map((product) => {
              const imgSrc = getImageUrl(product.imageUrl);
              const bonusPts = getProductBonusPoints(product.productId);

              return (
                <button
                  key={product.productId}
                  type="button"
                  onClick={() => addToCart(product)}
                  className="pos-product-card"
                >
                  <div>
                    <div className="pos-product-img-wrap">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={product.productName}
                          className="pos-product-img"
                        />
                      ) : (
                        <div className="pos-product-img-placeholder">
                          <Coffee size={26} />
                        </div>
                      )}

                      {bonusPts > 0 && (
                        <span className="pos-bonus-badge">
                          <Coins size={11} />+{bonusPts} điểm
                        </span>
                      )}
                    </div>

                    <div className="pos-product-name">{product.productName}</div>
                    <div className="pos-product-category">{product.category || 'Đồ uống'}</div>
                  </div>

                  <div className="pos-product-footer">
                    <span className="pos-product-price">{formatVND(product.price)}</span>
                    <span className="pos-add-btn">
                      <Plus size={15} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CỘT PHẢI: HÓA ĐƠN & TÍCH ĐIỂM */}
      <div className="pos-sidebar">
        <div className="white-card">
          <div className="pos-cart-header">
            <div className="pos-title-group">
              <Receipt size={19} color="#8c5a32" />
              <h2 className="pos-section-title">Hóa đơn hiện tại</h2>
            </div>

            {cartItems.length > 0 && (
              <button type="button" onClick={resetOrder} className="pos-reset-btn">
                Làm mới
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div className="pos-cart-empty">
              Chưa có món nào. Bấm vào đồ uống bên trái để thêm vào hóa đơn.
            </div>
          ) : (
            <div className="pos-cart-list">
              {cartItems.map((item) => {
                const itemBonus = getProductBonusPoints(item.productId);
                return (
                  <div key={item.productId} className="pos-cart-item">
                    <div className="pos-cart-item-info">
                      <div className="pos-cart-item-name">
                        <span>{item.productName}</span>
                        {itemBonus > 0 && (
                          <span className="pos-cart-bonus-tag">
                            +{itemBonus * item.quantity} điểm KM
                          </span>
                        )}
                      </div>
                      <div className="pos-cart-item-meta">
                        {formatVND(item.price)} x {item.quantity} ={' '}
                        <strong>{formatVND(item.price * item.quantity)}</strong>
                      </div>
                    </div>

                    <div className="pos-cart-controls">
                      <button
                        type="button"
                        className="btn-outline pos-qty-btn"
                        onClick={() => updateQuantity(item.productId, -1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span className="pos-qty-value">{item.quantity}</span>
                      <button
                        type="button"
                        className="btn-outline pos-qty-btn"
                        onClick={() => updateQuantity(item.productId, 1)}
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="pos-remove-btn"
                        title="Xóa món"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tra cứu SĐT khách hàng */}
          <div className="pos-customer-box">
            <label className="pos-customer-label">
              <UserCheck size={15} color="#8c5a32" />
              Số điện thoại khách hàng (tích điểm — không bắt buộc)
            </label>

            <div className="pos-customer-search">
              <input
                type="tel"
                className="form-control"
                placeholder="Nhập SĐT để tìm khách (hoặc bỏ trống)"
                value={customerPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupCustomer();
                  }
                }}
              />
              <button
                type="button"
                className="btn-outline pos-lookup-btn"
                disabled={lookupLoading || !customerPhone.trim()}
                onClick={() => handleLookupCustomer()}
              >
                {lookupLoading ? 'Đang tìm...' : 'Tìm khách'}
              </button>
              {(customerPhone || matchedCustomer) && (
                <button
                  type="button"
                  onClick={handleClearCustomer}
                  className="pos-clear-customer-btn"
                  title="Xóa khách hàng"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {matchedCustomer && (
              <div className="pos-matched-customer">
                <div>
                  <strong>{matchedCustomer.fullName}</strong>
                  {matchedCustomer.phone ? ` · ${matchedCustomer.phone}` : ''}
                </div>
                <span className="pos-customer-points">
                  Hiện có: {matchedCustomer.currentPoints} điểm
                </span>
              </div>
            )}

            {lookupMessage && !matchedCustomer && (
              <div className="pos-lookup-msg">{lookupMessage}</div>
            )}

            <div className="pos-points-summary">
              <span className="pos-points-label">
                <Coins size={15} color="#d49b35" />
                Điểm tích lũy dự kiến:
              </span>
              <strong className="pos-points-value">
                +{estimatedPoints.totalPoints} điểm
              </strong>
            </div>

            {(matchedCustomer || customerPhone.trim()) && estimatedPoints.bonusPoints > 0 && (
              <div className="pos-points-breakdown">
                Gồm +{estimatedPoints.basePoints} điểm cơ bản và +{estimatedPoints.bonusPoints} điểm thưởng khuyến mãi.
              </div>
            )}

            {(matchedCustomer || customerPhone.trim()) &&
              pointRateDisplay > 0 &&
              !estimatedPoints.eligible && (
                <div className="pos-points-warning">
                  Chưa đạt mức hóa đơn tối thiểu ({formatVND(minAmountDisplay)}) để tính điểm quy tắc chuẩn.
                </div>
              )}

            {(matchedCustomer || customerPhone.trim()) && pointRateDisplay > 0 && (
              <div className="pos-points-rule">
                Quy tắc đang áp dụng: {formatVND(pointRateDisplay)} = 1 điểm.
              </div>
            )}
          </div>

          <div className="pos-payment-row">
            <div>
              <label className="pos-field-label">Thanh toán</label>
              <select
                className="form-control"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="CASH">Tiền mặt</option>
                <option value="TRANSFER">Chuyển khoản</option>
              </select>
            </div>
            <div>
              <label className="pos-field-label">Ghi chú</label>
              <input
                type="text"
                className="form-control"
                placeholder="Ít đường, ít đá..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div className="pos-total-row">
            <span className="pos-total-label">Tổng thanh toán</span>
            <span className="pos-total-amount">{formatVND(totalAmount)}</span>
          </div>

          <div className="pos-actions">
            <button
              type="button"
              className="btn-gold pos-submit-btn"
              disabled={submitting || cartItems.length === 0}
              onClick={() => handleCreateInvoice(true)}
            >
              {submitting ? 'Đang xử lý...' : 'Tạo hóa đơn & Xác nhận thanh toán (PAID)'}
            </button>

            <button
              type="button"
              className="btn-outline pos-unpaid-btn"
              disabled={submitting || cartItems.length === 0}
              onClick={() => handleCreateInvoice(false)}
            >
              Tạo hóa đơn chờ thanh toán (UNPAID)
            </button>
          </div>
        </div>

        {currentInvoice && (
          <div className="white-card pos-current-invoice">
            <div className="pos-invoice-header">
              <span className="pos-invoice-title">
                <CheckCircle2 size={16} color="#2e6f40" />
                Hóa đơn #{currentInvoice.invoiceId ?? currentInvoice.id ?? 'Mới'}
              </span>
              <span
                className={`status-pill ${currentInvoice.status === 'PAID' ? 'active' : 'inactive'}`}
              >
                {currentInvoice.status}
              </span>
            </div>

            <div className="pos-invoice-body">
              Tổng tiền: <strong>{formatVND(currentInvoice.totalAmount ?? totalAmount)}</strong>
              {currentInvoice.status === 'PAID' && (matchedCustomer || customerPhone.trim()) && (
                <div className="pos-invoice-bc-note">
                  Điểm thưởng đã kích hoạt & chờ đồng bộ lên Blockchain.
                </div>
              )}
            </div>

            <div className="pos-invoice-actions">
              {currentInvoice.status !== 'PAID' && (
                <button
                  type="button"
                  className="btn-gold pos-invoice-action-btn"
                  disabled={submitting}
                  onClick={handlePayExistingInvoice}
                >
                  Xác nhận thanh toán ngay
                </button>
              )}
              <button
                type="button"
                className="btn-outline pos-invoice-action-btn"
                onClick={resetOrder}
              >
                Hóa đơn mới
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}