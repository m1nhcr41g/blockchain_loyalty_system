import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Eye, EyeOff } from 'lucide-react';
import authApi from '../../api/authApi';
import './LoginPage.css';
import coffeeImg from '../../assets/login.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login(formData);
      const payload = res.data?.data || res.data;
      const { accessToken, refreshToken, user } = payload;

      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
      if (user) localStorage.setItem('user', JSON.stringify(user));

      // Điều hướng theo vai trò từ Backend
      const role = (user?.role || user?.roleName || '').toUpperCase();
      if (role === 'ADMIN') navigate('/admin/products');
      else if (role === 'STAFF') navigate('/staff/customers');
      else navigate('/customer/profile');
    } catch (err) {
      setError(err.response?.data?.message || 'Email hoặc mật khẩu không chính xác.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      {/* Cột trái: Thương hiệu & Minh họa tích điểm */}
      <div className="login-left">
        <div className="brand-header">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#d4af6a">
            <path d="M12 2C7.5 2 4 6.5 4 12s3.5 10 8 10 8-4.5 8-10S16.5 2 12 2zm0 18c-1.1 0-2-2.5-2-8s.9-8 2-8 2 2.5 2 8-.9 8-2 8z" />
          </svg>
          <span>THE DAILY GRIND</span>
        </div>

        {/* Minh họa SVG ly cà phê & huy hiệu điểm thưởng */}
        <div className="illustration-box">
            <img src={coffeeImg} alt="Iced Milk Coffee" className="coffee-hero-img" />
        </div>

        <h1 className="brand-tagline">
          <span>Thưởng thức món đồ uống mỗi ngày, nhận ngay phần thưởng.</span>
          Tích điểm qua từng ngụm.
        </h1>
      </div>

      {/* Cột phải: Form Đăng nhập */}
      <div className="login-right">
        <div className="login-form-box">
          <h2 className="login-title">Đăng nhập</h2>
          <p className="login-subtitle">Chào mừng bạn đã quay trở lại. Truy cập các phần thưởng và điểm thưởng của bạn</p>

          {error && <div className="error-alert">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="Enter your email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">Mật khẩu</label>
              <div className="input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••••"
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

            <div className="forgot-row">
              <Link to="/forgot-password" className="forgot-link">
                Quên mật khẩu?
              </Link>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="register-footer">
            Bạn chưa có tài khoản? <Link to="/register">Đăng ký</Link>
          </div>
        </div>
      </div>
    </div>
  );
}