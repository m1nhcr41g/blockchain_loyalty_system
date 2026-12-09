import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Receipt,
  FileText,
  Gift,
  LogOut,
  Coffee,
} from 'lucide-react';

import './AdminLayout.css';

export default function StaffLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{"fullName":"Staff","role":"STAFF"}');

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const getPageHeader = () => {
    const path = location.pathname;
    if (path.includes('/staff/invoices')) {
      return { title: 'Invoices Management', crumb: 'Staff / Invoices' };
    }
    if (path.includes('/staff/redemptions')) {
      return { title: 'Redemptions & Deliveries', crumb: 'Staff / Redemptions' };
    }
    return { title: 'Staff Workspace', crumb: 'Staff' };
  };

  const headerInfo = getPageHeader();

  return (
    <div className="admin-layout">
      {/* Sidebar màu sữa giống Admin */}
      <aside className="admin-sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="brand-logo-circle">
              <Coffee size={20} />
            </div>
            <div className="brand-text">
              <h2>TriBean</h2>
              <span>STAFF PANEL</span>
            </div>
          </div>

          <nav className="sidebar-menu">
            <div className="menu-group-label">COUNTER & LOYALTY</div>
            <NavLink
              to="/staff/pos"
              className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            >
              <Receipt size={18} /> POS / Create Invoice
            </NavLink>
            <NavLink
              to="/staff/invoices"
              className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            >
              <FileText size={18} /> Invoices
            </NavLink>
            <NavLink
              to="/staff/redemptions"
              className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}
            >
              <Gift size={18} /> Redemptions
            </NavLink>
          </nav>
        </div>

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
          <button className="logout-icon-btn" onClick={handleLogout} title="Đăng xuất">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Vùng nội dung bên phải nền trắng */}
      <div className="admin-main-wrapper">
        <header className="admin-topbar">
          <div className="topbar-title-group">
            <h1>{headerInfo.title}</h1>
            <div className="topbar-breadcrumb">{headerInfo.crumb}</div>
          </div>
          <div className="admin-avatar-circle">
            {(user.fullName || 'S').charAt(0).toUpperCase()}
          </div>
        </header>

        <main className="admin-content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}