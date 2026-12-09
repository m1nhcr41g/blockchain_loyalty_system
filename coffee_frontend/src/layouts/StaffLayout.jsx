import { NavLink, Outlet, useNavigate } from 'react-router';
import { Coffee, Gift, Receipt, FileText, LogOut } from 'lucide-react';
import './AdminLayout.css';

export default function StaffLayout() {
  const navigate = useNavigate();

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{"fullName":"Staff","role":"STAFF"}');
    } catch {
      return { fullName: 'Staff', role: 'STAFF' };
    }
  })();

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo-circle">
            <Coffee size={20} />
          </div>
          <div className="brand-text">
            <h2>TriBean Coffee</h2>
            <span>Nhân viên</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <div className="menu-group-label">Quầy nhân viên</div>

          <NavLink
            to="/staff"
            end
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Gift size={18} />
            <span>Quà & Đổi quà</span>
          </NavLink>

          <NavLink
            to="/staff/pos"
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <Receipt size={18} />
            <span>Tạo hóa đơn (POS)</span>
          </NavLink>

          <NavLink
            to="/staff/invoices"
            className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
          >
            <FileText size={18} />
            <span>Lịch sử hóa đơn</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="admin-profile-mini">
            <div className="admin-avatar-circle">
              {(user.fullName || 'S').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="admin-info-text">{user.fullName || 'Staff'}</div>
              <div className="admin-info-role">{user.role || 'STAFF'}</div>
            </div>
          </div>

          <button
            type="button"
            className="logout-icon-btn"
            onClick={handleLogout}
            title="Đăng xuất"
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="admin-main-wrapper">
        <header className="admin-topbar">
          <div className="topbar-title-group">
            <h1>Quầy Nhân Viên</h1>
            {/* <div className="topbar-breadcrumb">Đổi quà · Tạo hóa đơn POS · Lịch sử hóa đơn</div> */}
          </div>
        </header>

        <main className="admin-content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}