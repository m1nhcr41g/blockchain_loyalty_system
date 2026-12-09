import { NavLink, Outlet, useNavigate } from 'react-router';
import { Coffee, FileText, Gift, LogOut, LayoutDashboard } from 'lucide-react';
import './AdminLayout.css';

export default function StaffPosLayout() {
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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#faf7f0',
        color: '#261710',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <header
        style={{
          height: '64px',
          backgroundColor: '#f5efe6',
          borderBottom: '1px solid #e6dccf',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="brand-logo-circle">
            <Coffee size={20} />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#261710' }}>
              TriBean POS — Tạo hóa đơn
            </div>
            <div style={{ fontSize: '11px', color: '#8c5a32', fontWeight: 600 }}>
              CHẾ ĐỘ QUẦY THU NGÂN
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <NavLink
            to="/staff"
            end
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            <LayoutDashboard size={15} /> Về giao diện Staff
          </NavLink>

          <NavLink
            to="/staff/invoices"
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            <FileText size={15} /> Danh sách hóa đơn
          </NavLink>

          <NavLink
            to="/staff/redemptions"
            className="btn-outline"
            style={{ padding: '8px 14px', fontSize: '13px' }}
          >
            <Gift size={15} /> Đổi quà
          </NavLink>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginLeft: '6px',
              paddingLeft: '12px',
              borderLeft: '1px solid #dfd3c3',
            }}
          >
            <div className="admin-avatar-circle">
              {(user.fullName || 'S').charAt(0).toUpperCase()}
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>
              {user.fullName || 'Staff'}
            </span>
            <button className="logout-icon-btn" onClick={handleLogout} title="Đăng xuất">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: '20px 24px' }}>
        <Outlet />
      </main>
    </div>
  );
}