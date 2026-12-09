import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import pointRuleApi from '../../api/pointRuleApi';
import './ProductPages.css';

function toDatetimeLocalInput(dateValue) {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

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
  });
}

export default function PointRulesPage() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // modalMode: 'create' | 'version' | null
  const [modalMode, setModalMode] = useState(null);
  const [targetRule, setTargetRule] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    ruleName: '',
    pointRate: '',
    minimumAmount: '0',
    startDate: toDatetimeLocalInput(),
  });

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await pointRuleApi.getAll();
      const rawData = res?.data?.data !== undefined ? res.data.data : res?.data;
      const list = Array.isArray(rawData)
        ? rawData
        : rawData?.rules || rawData?.items || rawData?.rows || [];
      setRules(list);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Không tải được danh sách quy tắc!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const activeRule = useMemo(
    () => rules.find((r) => r.status === 'ACTIVE') || null,
    [rules]
  );

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchName = (r.ruleName || '')
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase());
      return matchStatus && matchName;
    });
  }, [rules, statusFilter, searchTerm]);

  const openCreateModal = () => {
    setModalMode('create');
    setTargetRule(null);
    setFormData({
      ruleName: '',
      pointRate: '',
      minimumAmount: '0',
      startDate: toDatetimeLocalInput(),
    });
  };

  const openVersionModal = (rule) => {
    setModalMode('version');
    setTargetRule(rule);
    setFormData({
      ruleName: rule.ruleName || '',
      pointRate: String(rule.pointRate ?? ''),
      minimumAmount: String(rule.minimumAmount ?? 0),
      startDate: toDatetimeLocalInput(),
    });
  };

  const closeModal = () => {
    if (submitting) return;
    setModalMode(null);
    setTargetRule(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ruleName: formData.ruleName.trim(),
        pointRate: Number(formData.pointRate),
        minimumAmount: Number(formData.minimumAmount || 0),
        startDate: formData.startDate
          ? new Date(formData.startDate).toISOString()
          : new Date().toISOString(),
      };

      if (modalMode === 'create') {
        await pointRuleApi.create(payload);
        toast.success('Tạo quy tắc tích điểm thành công!');
      } else if (modalMode === 'version' && targetRule) {
        await pointRuleApi.update(targetRule.ruleId, payload);
        toast.success('Đã tạo phiên bản quy tắc mới!');
      }

      closeModal();
      await fetchRules();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Lưu quy tắc thất bại!');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">Point Rules Management</h2>
          <p className="page-subtext">
            Thiết lập tỷ lệ quy đổi tiền sang điểm và theo dõi lịch sử phiên bản quy tắc.
          </p>
        </div>

        <button type="button" className="btn-gold" onClick={openCreateModal}>
          <Plus size={18} /> Tạo quy tắc mới
        </button>
      </div>

      {/* Thẻ quy tắc đang áp dụng */}
      <div
        className="white-card"
        style={{
          marginBottom: '24px',
          borderColor: '#d49b35',
          backgroundColor: '#fffdf9',
        }}
      >
        {activeRule ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <span style={{ fontWeight: 700, fontSize: '15px', color: '#261710' }}>
                  {activeRule.ruleName}
                </span>
                <span className="status-pill active">Đang áp dụng</span>
              </div>

              <div style={{ fontSize: '28px', fontWeight: 700, color: '#261710', marginBottom: '8px' }}>
                {formatVND(activeRule.pointRate)} = 1 điểm
              </div>

              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', fontSize: '13px', color: '#6e5d54' }}>
                <span>
                  Hóa đơn tối thiểu: <strong style={{ color: '#261710' }}>{formatVND(activeRule.minimumAmount)}</strong>
                </span>
                <span>
                  Áp dụng từ: <strong style={{ color: '#261710' }}>{formatDateTime(activeRule.startDate)}</strong>
                </span>
              </div>
            </div>

            <button type="button" className="btn-outline" onClick={() => openVersionModal(activeRule)}>
              <Pencil size={15} /> Điều chỉnh quy tắc
            </button>
          </div>
        ) : (
          <div style={{ fontSize: '14px', color: '#6e5d54' }}>
            {loading
              ? 'Đang tải quy tắc đang áp dụng...'
              : 'Chưa có quy tắc nào đang ACTIVE. Nhấn "Tạo quy tắc mới" để bắt đầu.'}
          </div>
        )}
      </div>

      {/* Bảng lịch sử quy tắc */}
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
            Lịch sử quy tắc tích điểm
          </h3>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '240px' }}>
              <Search
                size={15}
                color="#8c7a6b"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '36px' }}
                placeholder="Tìm tên quy tắc..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: '170px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang áp dụng</option>
              <option value="INACTIVE">Ngừng áp dụng</option>
            </select>
          </div>
        </div>

        <table className="clean-table">
          <thead>
            <tr>
              <th>Tên quy tắc</th>
              <th>Tỷ lệ quy đổi</th>
              <th>Hóa đơn tối thiểu</th>
              <th>Ngày bắt đầu</th>
              <th>Ngày kết thúc</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : filteredRules.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#8c7a6b' }}>
                  Không có quy tắc nào.
                </td>
              </tr>
            ) : (
              filteredRules.map((rule) => {
                const isActive = rule.status === 'ACTIVE';
                return (
                  <tr key={rule.ruleId}>
                    <td style={{ fontWeight: 600 }}>{rule.ruleName}</td>
                    <td>{formatVND(rule.pointRate)} = 1 điểm</td>
                    <td>{formatVND(rule.minimumAmount)}</td>
                    <td>{formatDateTime(rule.startDate)}</td>
                    <td>{rule.endDate ? formatDateTime(rule.endDate) : '—'}</td>
                    <td>
                      <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
                        {isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal tạo mới / tạo phiên bản mới */}
      {modalMode && (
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
          <div className="white-card" style={{ width: '100%', maxWidth: '460px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <h3 className="card-section-title" style={{ margin: 0 }}>
                {modalMode === 'create'
                  ? 'Tạo quy tắc tích điểm mới'
                  : 'Tạo phiên bản quy tắc mới'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6e5d54' }}
              >
                <X size={18} />
              </button>
            </div>

            {modalMode === 'version' && (
              <div
                style={{
                  backgroundColor: '#faf7f0',
                  border: '1px solid #e6dccf',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  fontSize: '12px',
                  color: '#6e5d54',
                  marginBottom: '16px',
                }}
              >
                Quy tắc hiện tại sẽ chuyển sang <strong>INACTIVE</strong> và lưu thành phiên bản mới để giữ toàn vẹn lịch sử.
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-field">
                <label>Tên quy tắc *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  maxLength={100}
                  placeholder="VD: Quy tắc chuẩn 2026"
                  value={formData.ruleName}
                  onChange={(e) => setFormData({ ...formData, ruleName: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label>Số tiền tương ứng 1 điểm (VNĐ) *</label>
                <input
                  type="number"
                  className="form-control"
                  required
                  min="1"
                  step="any"
                  placeholder="10000"
                  value={formData.pointRate}
                  onChange={(e) => setFormData({ ...formData, pointRate: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label>Giá trị hóa đơn tối thiểu (VNĐ)</label>
                <input
                  type="number"
                  className="form-control"
                  min="0"
                  step="any"
                  value={formData.minimumAmount}
                  onChange={(e) => setFormData({ ...formData, minimumAmount: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label>Ngày bắt đầu áp dụng *</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  required
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn-outline" onClick={closeModal} disabled={submitting}>
                  Hủy
                </button>
                <button type="submit" className="btn-gold" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : 'Lưu quy tắc'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}