import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Save } from 'lucide-react';
import userApi from '../../api/userApi';
import './ProductPages.css';

export default function StaffFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    employeeCode: '',
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    const loadDetail = async () => {
      try {
        const res = await userApi.getById(id);
        const data = res.data?.data || res.data;
        setFormData({
          employeeCode: data.employeeCode || '',
          fullName: data.fullName || '',
          email: data.email || '',
          phone: data.phone || data.phoneNumber || '',
          password: '',
        });
      } catch (err) {
        setErrorMsg(err.response?.data?.message || 'Không tải được thông tin nhân viên.');
      }
    };
    loadDetail();
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanCode = formData.employeeCode.trim().toUpperCase();
    const cleanName = formData.fullName.trim();
    const cleanEmail = formData.email.trim();
    const cleanPhone = formData.phone.trim();
    const cleanPassword = formData.password.trim();

    if (!cleanCode || !cleanName || !cleanEmail || !cleanPhone) {
      setErrorMsg('Vui lòng nhập đầy đủ Mã nhân viên, Họ tên, Email và Số điện thoại.');
      return;
    }

    const phoneRegex = /^(03|05|07|08|09)\d{8}$/;
    if (!phoneRegex.test(cleanPhone)) {
      setErrorMsg('Số điện thoại phải gồm 10 chữ số (đầu số 03, 05, 07, 08, 09).');
      return;
    }

    if (!isEdit && (cleanPassword.length < 6 || cleanPassword.length > 10)) {
      setErrorMsg('Mật khẩu khởi tạo phải có độ dài từ 6 đến 10 ký tự.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await userApi.updateStaff(id, {
          employeeCode: cleanCode,
          fullName: cleanName,
          phone: cleanPhone,
        });
      } else {
        await userApi.createStaff({
          employeeCode: cleanCode,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password: cleanPassword,
        });
      }
      navigate('/admin/staffs');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Lưu thông tin nhân viên thất bại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">{isEdit ? 'Chỉnh sửa tài khoản nhân viên' : 'Thêm nhân viên mới'}</h2>
          <p className="page-subtext">
            {isEdit
              ? 'Cập nhật mã nhân viên, họ tên và số điện thoại.'
              : 'Tạo tài khoản nhân viên mới cho nghiệp vụ bán hàng và tích điểm.'}
          </p>
        </div>
        <button className="btn-outline" onClick={() => navigate('/admin/staffs')}>
          <ArrowLeft size={16} /> Quay lại danh sách
        </button>
      </div>

      <div className="white-card" style={{ maxWidth: '620px' }}>
        {errorMsg && (
          <div
            style={{
              backgroundColor: '#fdecea',
              color: '#b71c1c',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 2fr',
              gap: '16px',
              marginBottom: '16px',
            }}
          >
            <div>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                Mã nhân viên <span style={{ color: '#b71c1c' }}>*</span>
              </label>
              <input
                type="text"
                maxLength={20}
                className="form-control"
                placeholder="VD: NV001"
                value={formData.employeeCode}
                onChange={(e) =>
                  setFormData({ ...formData, employeeCode: e.target.value.toUpperCase() })
                }
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                Họ và tên <span style={{ color: '#b71c1c' }}>*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="VD: Nguyễn Văn A"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Email <span style={{ color: '#b71c1c' }}>*</span>
            </label>
            <input
              type="email"
              className="form-control"
              placeholder="VD: staff01@tribean.vn"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              disabled={isEdit}
              style={isEdit ? { backgroundColor: '#f5f2ed', cursor: 'not-allowed' } : {}}
              required
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Số điện thoại <span style={{ color: '#b71c1c' }}>*</span>
            </label>
            <input
              type="text"
              maxLength={10}
              className="form-control"
              placeholder="VD: 0987654321"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>

          {!isEdit && (
            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                Mật khẩu khởi tạo (6 - 10 ký tự) <span style={{ color: '#b71c1c' }}>*</span>
              </label>
              <input
                type="password"
                minLength={6}
                maxLength={10}
                className="form-control"
                placeholder="Nhập mật khẩu từ 6 đến 10 ký tự"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="submit" className="btn-gold" disabled={loading}>
              <Save size={16} /> {loading ? 'Đang lưu...' : isEdit ? 'Cập nhật nhân viên' : 'Tạo nhân viên'}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => navigate('/admin/staffs')}
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}