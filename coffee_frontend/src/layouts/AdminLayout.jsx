import { NavLink, Outlet, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Package,
  Percent,
  Coins,
  Gift,
  Receipt,
  PackageCheck,
  Users,
  UserCheck,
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
    if (path.includes('/products/add')) return { title: 'Thêm sản phẩm', crumb: 'Quản trị / Sản phẩm / Thêm mới' };
    if (path.includes('/products/edit')) return { title: 'Chỉnh sửa sản phẩm', crumb: 'Quản trị / Sản phẩm / Chỉnh sửa' };
    if (path.includes('/products')) return { title: 'Sản phẩm', crumb: 'Quản trị / Sản phẩm' };
    if (path.includes('/promotions/add')) return { title: 'Thêm khuyến mãi', crumb: 'Quản trị / Khuyến mãi / Thêm mới' };
    if (path.includes('/promotions/edit')) return { title: 'Chỉnh sửa khuyến mãi', crumb: 'Quản trị / Khuyến mãi / Chỉnh sửa' };
    if (path.includes('/promotions')) return { title: 'Khuyến mãi', crumb: 'Quản trị / Khuyến mãi' };
    if (path.includes('/point-rules')) return { title: 'Quy tắc tích điểm', crumb: 'Quản trị / Quy tắc tích điểm' };
    if (path.includes('/rewards/add')) return { title: 'Thêm quà đổi thưởng', crumb: 'Quản trị / Quà đổi thưởng / Thêm mới' };
    if (path.includes('/rewards/edit')) return { title: 'Chỉnh sửa quà đổi thưởng', crumb: 'Quản trị / Quà đổi thưởng / Chỉnh sửa' };
    if (path.includes('/rewards')) return { title: 'Quà đổi thưởng', crumb: 'Quản trị / Quà đổi thưởng' };
    if (path.includes('/invoices')) return { title: 'Hóa đơn', crumb: 'Quản trị / Hóa đơn' };
    if (path.includes('/redemptions')) return { title: 'Đơn đổi quà', crumb: 'Quản trị / Đơn đổi quà' };
    if (path.includes('/transactions')) return { title: 'Giao dịch điểm', crumb: 'Quản trị / Giao dịch' };
    if (path.includes('/customers')) return { title: 'Khách hàng', crumb: 'Quản trị / Khách hàng' };
    if (path.includes('/staffs/add')) return { title: 'Thêm nhân viên', crumb: 'Quản trị / Nhân viên / Thêm mới' };
    if (path.includes('/staffs/edit')) return { title: 'Chỉnh sửa nhân viên', crumb: 'Quản trị / Nhân viên / Chỉnh sửa' };
    if (path.includes('/staffs')) return { title: 'Nhân viên', crumb: 'Quản trị / Nhân viên' };
    return { title: 'Bảng điều khiển', crumb: 'Quản trị / Bảng điều khiển' };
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
            <div className="menu-group-label">TỔNG QUAN CHÍNH</div>
            <NavLink to="/admin/dashboard" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} /> Thống kê
            </NavLink>

            <div className="menu-group-label">CỬA HÀNG VÀ TÍCH ĐIỂM</div>
            <NavLink to="/admin/products" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Package size={18} /> Sản phẩm
            </NavLink>
            <NavLink to="/admin/promotions" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Percent size={18} /> Khuyến mãi
            </NavLink>
            <NavLink to="/admin/point-rules" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Coins size={18} /> Quy tắc tích điểm
            </NavLink>
            <NavLink to="/admin/rewards" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Gift size={18} /> Quà đổi điểm
            </NavLink>
            <NavLink to="/admin/invoices" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Receipt size={18} /> Hóa đơn
            </NavLink>
            <NavLink to="/admin/redemptions" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <PackageCheck size={18} /> Đơn đổi quà
            </NavLink>
            <NavLink to="/admin/transactions" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <ArrowLeftRight size={18} /> Giao dịch
            </NavLink>

            <div className="menu-group-label">HỆ THỐNG</div>
            <NavLink to="/admin/customers" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <Users size={18} /> Khách hàng
            </NavLink>
            <NavLink to="/admin/staffs" className={({ isActive }) => `menu-item ${isActive ? 'active' : ''}`}>
              <UserCheck size={18} /> Nhân viên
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
          <button type="button" className="logout-icon-btn" onClick={handleLogout} title="Đăng xuất">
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