import { NavLink, Outlet, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Package,
  Percent,
  Coins,
  Users,
  ArrowLeftRight,
  LogOut,
  Coffee,
} from 'lucide-react';
import './AdminLayout.css';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{"fullName":"Admin","role":"ADMIN"}');

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Tự động cập nhật tiêu đề & breadcrumb theo đường dẫn
  const getPageHeader = () => {
    const path = location.pathname;
    if (path.includes('/products/add')) return { title: 'Add Product', crumb: 'Admin / Products / Add' };
    if (path.includes('/products/edit')) return { title: 'Edit Product', crumb: 'Admin / Products / Edit' };
    if (path.includes('/products')) return { title: 'Products', crumb: 'Admin / Products' };
    if (path.includes('/promotions')) return { title: 'Promotions', crumb: 'Admin / Promotions' };
    if (path.includes('/point-rules')) return { title: 'Point Rules', crumb: 'Admin / Point Rules' };
    if (path.includes('/transactions')) return { title: 'Point Transactions', crumb: 'Admin / Transactions' };
    if (path.includes('/users')) return { title: 'Users Management', crumb: 'Admin / Users' };
    return { title: 'Dashboard', crumb: 'Admin / Dashboard' };
  };

  const headerInfo = getPageHeader();

  return (
    <div className="admin-layout">
      {/* Sidebar màu sữa */}
      <aside className="admin-sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="brand-logo-circle">
              <Coffee size={20} />
            </div>
            <div className="brand-text">
              <h2>TriBean</h2>
              <span>ADMIN PANEL</span>
            </div>
          </div>

          <nav className="sidebar-menu">
            <div className="menu-group-label">MAIN</div>
            <NavLink to="/admin/dashboard" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} /> Dashboard
            </NavLink>

            <div className="menu-group-label">STORE & LOYALTY</div>
            <NavLink to="/admin/products" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Package size={18} /> Products
            </NavLink>
            <NavLink to="/admin/promotions" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Percent size={18} /> Promotions
            </NavLink>
            <NavLink to="/admin/point-rules" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Coins size={18} /> Point Rules
            </NavLink>
            <NavLink to="/admin/transactions" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <ArrowLeftRight size={18} /> Transactions
            </NavLink>
            <div className="menu-group-label">SYSTEM</div>
            <NavLink to="/admin/users" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Users size={18} /> Users
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="admin-profile-mini">
            <div className="admin-avatar-circle">
              {(user.fullName || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="admin-info-text">{user.fullName || 'Admin'}</div>
              <div className="admin-info-role">{user.role || 'Admin'}</div>
            </div>
          </div>
          <button className="logout-icon-btn" onClick={handleLogout} title="Đăng xuất">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Vùng nội dung chính bên phải nền trắng */}
      <div className="admin-main-wrapper">
        <header className="admin-topbar">
          <div className="topbar-title-group">
            <h1>{headerInfo.title}</h1>
            <div className="topbar-breadcrumb">{headerInfo.crumb}</div>
          </div>
          <div className="admin-avatar-circle">
            {(user.fullName || 'A').charAt(0).toUpperCase()}
          </div>
        </header>

        <main className="admin-content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}