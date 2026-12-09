import { NavLink, Outlet, useNavigate } from 'react-router';
import { Gift, History, UserCircle, LogOut, Coffee, Tag } from 'lucide-react';
import './CustomerLayout.css';

export default function CustomerLayout() {
  const navigate = useNavigate();

  let currentUser = {};
  try {
    currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    currentUser = {};
  }

  const displayName = currentUser.fullName || currentUser.email || 'Khách hàng';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="cust-shell">
      <header className="cust-navbar">
        <div className="cust-navbar-inner">
          {/* Thương hiệu */}
          <NavLink to="/customer/profile" className="cust-brand">
            <Coffee size={22} color="#c68b2c" />
            <span>TRIBEAN COFFEE</span>
            <span className="cust-brand-badge">THÀNH VIÊN</span>
          </NavLink>

          {/* 4 mục điều hướng chính của Customer */}
          <nav className="cust-nav-links">
            <NavLink
              to="/customer/rewards"
              className={({ isActive }) => `cust-nav-item ${isActive ? 'active' : ''}`}
            >
              <Gift size={17} /> Đổi điểm thưởng
            </NavLink>

            <NavLink
              to="/customer/promotions"
              className={({ isActive }) => `cust-nav-item ${isActive ? 'active' : ''}`}
            >
              <Tag size={17} /> Khuyến mãi
            </NavLink>

            <NavLink
              to="/customer/history"
              className={({ isActive }) => `cust-nav-item ${isActive ? 'active' : ''}`}
            >
              <History size={17} /> Quà & Lịch sử điểm
            </NavLink>

            <NavLink
              to="/customer/profile"
              className={({ isActive }) => `cust-nav-item ${isActive ? 'active' : ''}`}
            >
              <UserCircle size={17} /> Tài khoản & Ví
            </NavLink>
          </nav>

          {/* Thông tin user & Đăng xuất */}
          <div className="cust-user-area">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                backgroundColor: '#faf7f2',
                border: '1px solid #ede4d7',
                padding: '6px 12px',
                borderRadius: '999px',
              }}
            >
              <UserCircle size={17} color="#9a6b16" />
              <span className="cust-user-name">{displayName}</span>
            </div>

            <button type="button" className="cust-logout-btn" onClick={handleLogout} title="Đăng xuất">
              <LogOut size={15} /> Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="cust-main">
        <Outlet />
      </main>
    </div>
  );
}