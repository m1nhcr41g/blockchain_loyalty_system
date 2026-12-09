import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminLayout from './layouts/AdminLayout';
import ProductManagePage from './pages/admin/ProductManagePage';
import ProductFormPage from './pages/admin/ProductFormPage';
import PointRulesPage from './pages/admin/PointRulesPage';
import StaffLayout from './layouts/StaffLayout';
import StaffPosLayout from './layouts/StaffPosLayout';
import StaffPosPage from './pages/staff/StaffPosPage';
import StaffInvoicesPage from './pages/staff/StaffInvoicesPage';
import StaffRedemptionsPage from './pages/staff/StaffRedemptionsPage';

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
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/products" replace />} />
            <Route path="products" element={<ProductManagePage />} />
            <Route path="products/add" element={<ProductFormPage />} />
            <Route path="products/edit/:id" element={<ProductFormPage />} />
            <Route path="point-rules" element={<PointRulesPage />} />
          </Route>

          {/* Khu vực Staff POS - Ẩn sidebar */}
          <Route path="/staff" element={<StaffPosLayout />}>
            <Route path="pos" element={<StaffPosPage />} />
          </Route>

          {/* Khu vực Staff quản lý hóa đơn & đổi quà - Có sidebar */}
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<Navigate to="/staff/pos" replace />} />
            <Route path="invoices" element={<StaffInvoicesPage />} />
            <Route path="redemptions" element={<StaffRedemptionsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;