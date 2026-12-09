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
import invoiceApi from '../../api/invoiceApi';
import '../admin/ProductPages.css';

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
      const [prodRes, ruleRes] = await Promise.allSettled([
        productApi.getPublicAll(),
        pointRuleApi.getAll('ACTIVE'),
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
    } catch {
      toast.error('Không tải được dữ liệu quầy POS');
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    loadPosData();
  }, []);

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

    const bonusPoints = cartItems.reduce(
      (sum, item) => sum + Number(item.bonusPoints || 0) * item.quantity,
      0
    );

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
  }, [matchedCustomer, customerPhone, cartItems, totalAmount, pointRateDisplay, minAmountDisplay]);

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
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1.55fr 1fr',
        gap: '20px',
        alignItems: 'start',
      }}
    >
      {/* CỘT TRÁI: DANH SÁCH ĐỒ UỐNG */}
      <div className="white-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coffee size={20} color="#8c5a32" />
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Thực đơn đồ uống</h2>
          </div>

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
              placeholder="Tìm tên món..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={active ? 'btn-gold' : 'btn-outline'}
                style={{ padding: '6px 14px', fontSize: '13px' }}
              >
                {cat === 'ALL' ? 'Tất cả' : cat}
              </button>
            );
          })}
        </div>

        {loadingMenu ? (
          <div style={{ padding: '32px', textAlign: 'center', color: '#6e5d54' }}>
            Đang tải thực đơn...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: '#8c7a6b' }}>
            Không tìm thấy đồ uống phù hợp.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
              gap: '14px',
            }}
          >
            {filteredProducts.map((product) => {
              const imgSrc = getImageUrl(product.imageUrl);
              return (
                <button
                  key={product.productId}
                  type="button"
                  onClick={() => addToCart(product)}
                  style={{
                    textAlign: 'left',
                    backgroundColor: '#fffdf9',
                    border: '1px solid #e6dccf',
                    borderRadius: '12px',
                    padding: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div>
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={product.productName}
                        style={{
                          width: '100%',
                          height: '110px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          marginBottom: '10px',
                          border: '1px solid #efe7db',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '110px',
                          borderRadius: '8px',
                          marginBottom: '10px',
                          backgroundColor: '#f5efe6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#8c7a6b',
                        }}
                      >
                        <Coffee size={26} />
                      </div>
                    )}

                    <div style={{ fontWeight: 700, fontSize: '14px', color: '#261710' }}>
                      {product.productName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#8c7a6b', marginTop: '2px' }}>
                      {product.category || 'Đồ uống'}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '6px',
                      borderTop: '1px dashed #e6dccf',
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: '14px', color: '#8c5a32' }}>
                      {formatVND(product.price)}
                    </span>
                    <span
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '7px',
                        backgroundColor: '#d49b35',
                        color: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="white-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Receipt size={19} color="#8c5a32" />
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Hóa đơn hiện tại</h2>
            </div>

            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={resetOrder}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#b71c1c',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Làm mới
              </button>
            )}
          </div>

          {cartItems.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                backgroundColor: '#faf7f0',
                borderRadius: '10px',
                border: '1px dashed #dfd3c3',
                color: '#8c7a6b',
                fontSize: '13px',
                marginBottom: '16px',
              }}
            >
              Chưa có món nào. Bấm vào đồ uống bên trái để thêm vào hóa đơn.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '280px',
                overflowY: 'auto',
                marginBottom: '16px',
                paddingRight: '4px',
              }}
            >
              {cartItems.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    backgroundColor: '#faf7f0',
                    border: '1px solid #ede4d7',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', color: '#261710' }}>
                      {item.productName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6e5d54' }}>
                      {formatVND(item.price)} x {item.quantity} ={' '}
                      <strong style={{ color: '#261710' }}>
                        {formatVND(item.price * item.quantity)}
                      </strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '4px 7px' }}
                      onClick={() => updateQuantity(item.productId, -1)}
                    >
                      <Minus size={13} />
                    </button>
                    <span style={{ minWidth: '22px', textAlign: 'center', fontWeight: 700, fontSize: '13px' }}>
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '4px 7px' }}
                      onClick={() => updateQuantity(item.productId, 1)}
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#b71c1c',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                      title="Xóa món"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tra cứu SĐT khách hàng để tích điểm (không bắt buộc) */}
          <div
            style={{
              backgroundColor: '#fffdf9',
              border: '1px solid #e6dccf',
              borderRadius: '10px',
              padding: '12px 14px',
              marginBottom: '14px',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#261710',
                marginBottom: '8px',
              }}
            >
              <UserCheck size={15} color="#8c5a32" />
              Số điện thoại khách hàng (tích điểm — không bắt buộc)
            </label>

            <div style={{ display: 'flex', gap: '8px' }}>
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
                className="btn-outline"
                style={{ padding: '0 12px', whiteSpace: 'nowrap', fontSize: '12px' }}
                disabled={lookupLoading || !customerPhone.trim()}
                onClick={() => handleLookupCustomer()}
              >
                {lookupLoading ? 'Đang tìm...' : 'Tìm khách'}
              </button>
              {(customerPhone || matchedCustomer) && (
                <button
                  type="button"
                  onClick={handleClearCustomer}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#8c7a6b',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                  title="Xóa khách hàng"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {matchedCustomer && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: '#f5efe6',
                  border: '1px solid #e6dccf',
                  fontSize: '12px',
                  color: '#261710',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong>{matchedCustomer.fullName}</strong>
                  {matchedCustomer.phone ? ` · ${matchedCustomer.phone}` : ''}
                </div>
                <span style={{ fontWeight: 700, color: '#8c5a32' }}>
                  Hiện có: {matchedCustomer.currentPoints} điểm
                </span>
              </div>
            )}

            {lookupMessage && !matchedCustomer && (
              <div style={{ fontSize: '11px', color: '#8c5a32', marginTop: '6px' }}>
                {lookupMessage}
              </div>
            )}

            <div
              style={{
                marginTop: '10px',
                paddingTop: '10px',
                borderTop: '1px dashed #e6dccf',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '13px',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6e5d54' }}>
                <Coins size={15} color="#d49b35" />
                Điểm tích lũy dự kiến:
              </span>
              <strong style={{ fontSize: '15px', color: '#8c5a32' }}>
                +{estimatedPoints.totalPoints} điểm
              </strong>
            </div>

            {(matchedCustomer || customerPhone.trim()) &&
              pointRateDisplay > 0 &&
              !estimatedPoints.eligible && (
                <div style={{ fontSize: '11px', color: '#b71c1c', marginTop: '4px' }}>
                  Chưa đạt mức hóa đơn tối thiểu ({formatVND(minAmountDisplay)}) để tính điểm quy tắc chuẩn.
                </div>
              )}

            {(matchedCustomer || customerPhone.trim()) && pointRateDisplay > 0 && (
              <div style={{ fontSize: '11px', color: '#8c7a6b', marginTop: '4px' }}>
                Quy tắc đang áp dụng: {formatVND(pointRateDisplay)} = 1 điểm.
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '10px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Thanh toán
              </label>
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
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Ghi chú
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ít đường, ít đá..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              padding: '12px 0',
              borderTop: '1px solid #e6dccf',
              marginBottom: '14px',
            }}
          >
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#4a3f3a' }}>Tổng thanh toán</span>
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#261710' }}>
              {formatVND(totalAmount)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              className="btn-gold"
              style={{ width: '100%', padding: '12px' }}
              disabled={submitting || cartItems.length === 0}
              onClick={() => handleCreateInvoice(true)}
            >
              {submitting ? 'Đang xử lý...' : 'Tạo hóa đơn & Xác nhận thanh toán (PAID)'}
            </button>

            <button
              type="button"
              className="btn-outline"
              style={{ width: '100%', padding: '10px' }}
              disabled={submitting || cartItems.length === 0}
              onClick={() => handleCreateInvoice(false)}
            >
              Tạo hóa đơn chờ thanh toán (UNPAID)
            </button>
          </div>
        </div>

        {currentInvoice && (
          <div
            className="white-card"
            style={{ borderColor: '#d49b35', backgroundColor: '#fffdf9' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 700, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={16} color="#2e6f40" />
                Hóa đơn #{currentInvoice.invoiceId ?? currentInvoice.id ?? 'Mới'}
              </span>
              <span
                className={`status-pill ${currentInvoice.status === 'PAID' ? 'active' : 'inactive'}`}
              >
                {currentInvoice.status}
              </span>
            </div>

            <div style={{ fontSize: '13px', color: '#6e5d54', marginBottom: '12px' }}>
              Tổng tiền: <strong style={{ color: '#261710' }}>{formatVND(currentInvoice.totalAmount ?? totalAmount)}</strong>
              {currentInvoice.status === 'PAID' && (matchedCustomer || customerPhone.trim()) && (
                <div style={{ marginTop: '4px', color: '#2e6f40', fontWeight: 600 }}>
                  Điểm thưởng đã kích hoạt & chờ đồng bộ lên Blockchain.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              {currentInvoice.status !== 'PAID' && (
                <button
                  type="button"
                  className="btn-gold"
                  style={{ flex: 1, padding: '9px' }}
                  disabled={submitting}
                  onClick={handlePayExistingInvoice}
                >
                  Xác nhận thanh toán ngay
                </button>
              )}
              <button
                type="button"
                className="btn-outline"
                style={{ flex: 1, padding: '9px' }}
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