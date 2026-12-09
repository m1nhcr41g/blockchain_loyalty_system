import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminLayout from './layouts/AdminLayout';
import ProductManagePage from './pages/admin/ProductManagePage';
import ProductFormPage from './pages/admin/ProductFormPage';
import PromotionManagePage from './pages/admin/PromotionManagePage';
import PromotionFormPage from './pages/admin/PromotionFormPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import CustomerTransactionsPage from './pages/customer/CustomerTransactionsPage';

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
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
          <Route path="promotions" element={<PromotionManagePage />} />
          <Route path="promotions/add" element={<PromotionFormPage />} />
          <Route path="promotions/edit/:id" element={<PromotionFormPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
        </Route>

        {/* Khu vực Khách hàng */}
        <Route path="/customer/transactions" element={<CustomerTransactionsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;