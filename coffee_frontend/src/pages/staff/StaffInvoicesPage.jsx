import { useEffect, useMemo, useState } from 'react';
import { Search, CheckCircle2, Eye, X, Ban } from 'lucide-react';
import toast from 'react-hot-toast';
import invoiceApi from '../../api/invoiceApi.js';
import '../admin/ProductPages.css';

function formatVND(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 đ';
  return `${new Intl.NumberFormat('vi-VN').format(num)} đ`;
}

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
    timeZone: 'UTC',
  });
}

function getErrMsg(err, fallback) {
  return err?.response?.data?.message || err?.message || fallback;
}

export default function StaffInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [actionId, setActionId] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const itemsPerPage = 5;

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await invoiceApi.getAll();
      const rawData = res?.data?.data ?? res?.data ?? res;
      const list = Array.isArray(rawData)
        ? rawData
        : rawData?.invoices || rawData?.items || rawData?.rows || [];
      setInvoices(list);
    } catch (err) {
      if (err?.response?.status !== 403) {
        toast.error(getErrMsg(err, 'Không tải được danh sách hóa đơn!'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return invoices.filter((inv) => {
      const status = inv.paymentStatus || inv.status || 'UNPAID';
      const matchStatus = statusFilter === 'ALL' || status === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;

      const idStr = String(inv.invoiceId ?? inv.id ?? '').toLowerCase();
      const nameStr = String(inv.customerName ?? '').toLowerCase();
      const staffStr = String(inv.staffName ?? '').toLowerCase();
      return idStr.includes(q) || nameStr.includes(q) || staffStr.includes(q);
    });
  }, [invoices, statusFilter, searchTerm]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInvoices = filtered.slice(startIndex, startIndex + itemsPerPage);

  const handleViewDetail = async (inv) => {
    const id = inv.invoiceId ?? inv.id;
    setSelectedInvoice(inv);
    try {
      const res = await invoiceApi.getById(id);
      const detailData = res?.data?.data ?? res?.data ?? res;
      if (detailData) setSelectedInvoice(detailData);
    } catch {
      // Giữ dữ liệu tóm tắt nếu không tải thêm được chi tiết
    }
  };

  const handleConfirmPayment = async (inv) => {
    const id = inv.invoiceId ?? inv.id;
    if (!id) return;

    setActionId(id);
    try {
      const res = await invoiceApi.confirmPayment(id);
      const updated = res?.data?.data ?? res?.data ?? res;
      toast.success('Đã xác nhận thanh toán hóa đơn (PAID)');
      await fetchInvoices();
      if (selectedInvoice && (selectedInvoice.invoiceId ?? selectedInvoice.id) === id) {
        setSelectedInvoice((prev) => ({
          ...prev,
          ...(updated || {}),
          paymentStatus: 'PAID',
        }));
      }
    } catch (err) {
      toast.error(getErrMsg(err, 'Xác nhận thanh toán thất bại!'));
    } finally {
      setActionId(null);
    }
  };

  const handleCancelInvoice = async (inv) => {
    const id = inv.invoiceId ?? inv.id;
    if (!id) return;

    setActionId(id);
    try {
      await invoiceApi.cancel(id);
      toast.success('Đã hủy hóa đơn');
      await fetchInvoices();
      if (selectedInvoice && (selectedInvoice.invoiceId ?? selectedInvoice.id) === id) {
        setSelectedInvoice((prev) => ({ ...prev, paymentStatus: 'CANCELLED' }));
      }
    } catch (err) {
      toast.error(getErrMsg(err, 'Hủy hóa đơn thất bại!'));
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          {/* <h2 className="page-heading">Quản lý hóa đơn</h2> */}
          {/* <p className="page-subtext">
            Theo dõi hóa đơn quầy, xác nhận thanh toán UNPAID và kiểm tra trạng thái tích điểm.
          </p> */}
        </div>
        <div style={{ display: 'flex', gap: '1px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* <Link to="/staff/pos" className="btn-gold">
            <Plus size={15} /> Tạo hóa đơn mới (POS)
          </Link> */}
        </div>
      </div>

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
          <div style={{ position: 'relative', width: '280px' }}>
            <Search
              size={15}
              color="#8c7a6b"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '36px' }}
              placeholder="Tìm mã hóa đơn, tên khách..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: '200px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PAID">Đã thanh toán (PAID)</option>
            <option value="UNPAID">Chờ thanh toán (UNPAID)</option>
            <option value="CANCELLED">Đã hủy (CANCELLED)</option>
          </select>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Mã HĐ</th>
              <th>Khách hàng</th>
              <th>Tổng tiền</th>
              <th>Điểm thưởng</th>
              <th>Trạng thái</th>
              <th>Thời gian</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải danh sách hóa đơn...
                </td>
              </tr>
            ) : paginatedInvoices.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không có hóa đơn phù hợp.
                </td>
              </tr>
            ) : (
              paginatedInvoices.map((inv) => {
                const id = inv.invoiceId ?? inv.id;
                const status = inv.paymentStatus || inv.status || 'UNPAID';
                const isPaid = status === 'PAID';
                const isUnpaid = status === 'UNPAID';
                const points = inv.totalPoint ?? inv.earnedPoints ?? 0;

                return (
                  <tr key={id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                      #{String(id).slice(0, 8)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.customerName || 'Khách hàng'}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatVND(inv.totalAmount)}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: '#8c5a32' }}>+{points} điểm</span>
                    </td>
                    <td>
                      <span className={`status-pill ${isPaid ? 'active' : 'inactive'}`}>
                        {status}
                      </span>
                    </td>
                    <td>{formatDateTime(inv.invoiceDate || inv.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '6px 10px' }}
                          onClick={() => handleViewDetail(inv)}
                          title="Xem chi tiết"
                        >
                          <Eye size={15} />
                        </button>

                        {isUnpaid && (
                          <>
                            <button
                              type="button"
                              className="btn-gold"
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                              disabled={actionId === id}
                              onClick={() => handleConfirmPayment(inv)}
                            >
                              <CheckCircle2 size={14} />
                              {actionId === id ? 'Đang xử lý...' : 'Thanh toán'}
                            </button>

                            <button
                              type="button"
                              className="btn-outline"
                              style={{ padding: '6px 10px', fontSize: '12px', color: '#b71c1c' }}
                              disabled={actionId === id}
                              onClick={() => handleCancelInvoice(inv)}
                              title="Hủy hóa đơn"
                            >
                              <Ban size={14} />
                            </button>
                          </>
                        )}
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
              <strong>{filtered.length}</strong> hóa đơn
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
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
                  type="button"
                  className={currentPage === page ? 'btn-gold' : 'btn-outline'}
                  style={{ padding: '6px 12px' }}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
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

      {selectedInvoice && (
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
          <div className="white-card" style={{ width: '100%', maxWidth: '500px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px',
              }}
            >
              <h3 className="card-section-title" style={{ margin: 0 }}>
                Chi tiết hóa đơn #{String(selectedInvoice.invoiceId ?? selectedInvoice.id).slice(0, 8)}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e5d54' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: '#4a3f3a', marginBottom: '14px', lineHeight: 1.6 }}>
              <div>
                <strong>Trạng thái:</strong> {selectedInvoice.paymentStatus || selectedInvoice.status}
              </div>
              <div>
                <strong>Khách hàng:</strong> {selectedInvoice.customerName || '—'}
              </div>
              <div>
                <strong>Nhân viên lập:</strong> {selectedInvoice.staffName || '—'}
              </div>
              <div>
                <strong>Tổng tiền:</strong> {formatVND(selectedInvoice.totalAmount)}
              </div>
              <div>
                <strong>Điểm thưởng:</strong> +{selectedInvoice.totalPoint ?? 0} điểm
              </div>
            </div>

            {Array.isArray(selectedInvoice.details || selectedInvoice.items) &&
              (selectedInvoice.details || selectedInvoice.items).length > 0 && (
                <div
                  style={{
                    borderTop: '1px solid #e6dccf',
                    paddingTop: '12px',
                    marginBottom: '16px',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '8px' }}>Danh sách món</div>
                  {(selectedInvoice.details || selectedInvoice.items).map((item, idx) => (
                    <div
                      key={item.invoiceDetailId || idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '4px 0',
                      }}
                    >
                      <span>
                        {item.productName || `Món #${item.productId}`} x {item.quantity}
                      </span>
                      <strong>
                        {formatVND(item.lineTotal ?? (item.unitPrice ?? 0) * item.quantity)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              {(selectedInvoice.paymentStatus || selectedInvoice.status) === 'UNPAID' && (
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() => handleConfirmPayment(selectedInvoice)}
                >
                  Xác nhận thanh toán (PAID)
                </button>
              )}
              <button
                type="button"
                className="btn-outline"
                onClick={() => setSelectedInvoice(null)}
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