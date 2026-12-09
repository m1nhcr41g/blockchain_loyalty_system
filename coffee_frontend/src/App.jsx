import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminLayout from './layouts/AdminLayout';
import ProductManagePage from './pages/admin/ProductManagePage';
import ProductFormPage from './pages/admin/ProductFormPage';
import PointRulesPage from './pages/admin/PointRulesPage';
import PromotionManagePage from './pages/admin/PromotionManagePage';
import PromotionFormPage from './pages/admin/PromotionFormPage';
import RewardManagePage from './pages/admin/RewardManagePage';
import RewardFormPage from './pages/admin/RewardFormPage';
import CustomerManagePage from './pages/admin/CustomerManagePage';
import StaffManagePage from './pages/admin/StaffManagePage';
import StaffFormPage from './pages/admin/StaffFormPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';

import StaffLayout from './layouts/StaffLayout';
import StaffPosLayout from './layouts/StaffPosLayout';
import StaffPosPage from './pages/staff/StaffPosPage';
import StaffInvoicesPage from './pages/staff/StaffInvoicesPage';
import StaffRedemptionsPage from './pages/staff/StaffRedemptionsPage';

import CustomerLayout from './layouts/CustomerLayout';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';
import CustomerRewardsPage from './pages/customer/CustomerRewardsPage';
import CustomerWalletHistoryPage from './pages/customer/CustomerWalletHistoryPage';
import CustomerPromotionsPage from './pages/customer/CustomerPromotionsPage';
import CustomerTransactionsPage from './pages/customer/CustomerTransactionsPage';

function getCurrentUserRole() {
  try {
    const token = localStorage.getItem('accessToken');
    const rawUser = localStorage.getItem('user');
    if (!token || !rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed?.role ? String(parsed.role).toUpperCase() : null;
  } catch {
    return null;
  }
}

function getDefaultRouteByRole(role) {
  if (role === 'ADMIN') return '/admin/products';
  if (role === 'STAFF') return '/staff';
  if (role === 'CUSTOMER') return '/customer/profile';
  return '/login';
}

function ProtectedRoute({ allowedRoles, children }) {
  const role = getCurrentUserRole();
  if (!role) {
    return <Navigate to="/login" replace />;
  }
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRouteByRole(role)} replace />;
  }
  return children;
}

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Khu vực Admin với Sidebar & Nội dung */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/products" replace />} />
            <Route path="products" element={<ProductManagePage />} />
            <Route path="products/add" element={<ProductFormPage />} />
            <Route path="products/edit/:id" element={<ProductFormPage />} />
            <Route path="point-rules" element={<PointRulesPage />} />
            <Route path="promotions" element={<PromotionManagePage />} />
            <Route path="promotions/add" element={<PromotionFormPage />} />
            <Route path="promotions/edit/:id" element={<PromotionFormPage />} />
            <Route path="rewards" element={<RewardManagePage />} />
            <Route path="rewards/add" element={<RewardFormPage />} />
            <Route path="rewards/edit/:id" element={<RewardFormPage />} />
            <Route path="customers" element={<CustomerManagePage />} />
            <Route path="staffs" element={<StaffManagePage />} />
            <Route path="staffs/add" element={<StaffFormPage />} />
            <Route path="staffs/edit/:id" element={<StaffFormPage />} />
            <Route path="transactions" element={<AdminTransactionsPage />} />
          </Route>

          {/* Khu vực Staff POS - Ẩn sidebar */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffPosLayout />
              </ProtectedRoute>
            }
          >
            <Route path="pos" element={<StaffPosPage />} />
          </Route>

          {/* Khu vực Staff quản lý hóa đơn & đổi quà - Có sidebar */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StaffRedemptionsPage />} />
            <Route path="invoices" element={<StaffInvoicesPage />} />
            <Route path="redemptions" element={<StaffRedemptionsPage />} />
          </Route>

          {/* Khu vực Customer */}
          <Route
            path="/customer"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER']}>
                <CustomerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/customer/profile" replace />} />
            <Route path="profile" element={<CustomerProfilePage />} />
            <Route path="rewards" element={<CustomerRewardsPage />} />
            <Route path="history" element={<CustomerWalletHistoryPage />} />
            <Route path="promotions" element={<CustomerPromotionsPage />} />
            <Route path="transactions" element={<CustomerTransactionsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;