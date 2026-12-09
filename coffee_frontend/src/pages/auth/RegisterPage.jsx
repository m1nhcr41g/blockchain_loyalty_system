import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import authApi from '../../api/authApi';
import './LoginPage.css';
import coffeeImg from '../../assets/login.png';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp!');
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword, ...payload } = formData;
      await authApi.register(payload);
      setSuccess('Đăng ký tài khoản thành công! Đang chuyển sang trang đăng nhập...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Đăng ký thất bại. Email hoặc số điện thoại có thể đã tồn tại.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      {/* Cột trái: Giữ nguyên giao diện màu sữa & ảnh ly cà phê như trang Login */}
      <div className="login-left">
        <div className="brand-header">
          <svg width="22" height="22" viewBox="0 0 24 24">
            <path d="M12 2C7.5 2 4 6.5 4 12s3.5 10 8 10 8-4.5 8-10S16.5 2 12 2zm0 18c-1.1 0-2-2.5-2-8s.9-8 2-8 2 2.5 2 8-.9 8-2 8z" />
          </svg>
          <span>THE DAILY GRIND</span>
        </div>

        <div className="illustration-box">
          <img src={coffeeImg} alt="Iced Milk Coffee" className="coffee-hero-img" />
        </div>

        <h1 className="brand-tagline">
          <span>Tham gia câu lạc bộ khách hàng thân thiết.</span>
          Bắt đầu tích lũy phần thưởng ngay hôm nay.
        </h1>
      </div>

      {/* Cột phải: Form Đăng ký với đầy đủ thông tin */}
      <div className="login-right">
        <div className="login-form-box">
          <h2 className="login-title">Đăng ký</h2>
          <p className="login-subtitle">Tài khoản để tích điểm qua từng ngụm thưởng thức.</p>

          {error && <div className="error-alert">{error}</div>}
          {success && (
            <div style={{
              backgroundColor: '#e8f5e9',
              color: '#1b5e20',
              padding: '10px 14px',
              borderRadius: '6px',
              fontSize: '14px',
              marginBottom: '20px',
              border: '1px solid #c8e6c9',
            }}>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="fullName">Họ và Tên</label>
              <input
                id="fullName"
                type="text"
                className="form-input"
                placeholder="Nhập họ và tên"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="Nhập email của bạn"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="phone">Số điện thoại</label>
              <input
                id="phone"
                type="tel"
                className="form-input"
                placeholder="Nhập số điện thoại của bạn"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Mật khẩu</label>
              <div className="input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirmPassword">Xác nhận mật khẩu</label>
              <div className="input-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Creating Account...' : 'Đăng ký'}
            </button>
          </form>

          <div className="register-footer">
            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
          </div>
        </div>
      </div>
    </div>
  );
}