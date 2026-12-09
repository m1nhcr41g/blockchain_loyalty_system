import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminLayout from './layouts/AdminLayout';
import ProductManagePage from './pages/admin/ProductManagePage';
import ProductFormPage from './pages/admin/ProductFormPage';
import PromotionManagePage from './pages/admin/PromotionManagePage';
import PromotionFormPage from './pages/admin/PromotionFormPage';
import RewardManagePage from './pages/admin/RewardManagePage';
import RewardFormPage from './pages/admin/RewardFormPage';
import CustomerManagePage from './pages/admin/CustomerManagePage';
import StaffManagePage from './pages/admin/StaffManagePage';
import StaffFormPage from './pages/admin/StaffFormPage';


import CustomerLayout from './layouts/CustomerLayout';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';
import CustomerRewardsPage from './pages/customer/CustomerRewardsPage';
import CustomerWalletHistoryPage from './pages/customer/CustomerWalletHistoryPage';
import CustomerPromotionsPage from './pages/customer/CustomerPromotionsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Khu vực Admin với Sidebar  & Nội dung  */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/products" replace />} />
          <Route path="products" element={<ProductManagePage />} />
          <Route path="products/add" element={<ProductFormPage />} />
          <Route path="products/edit/:id" element={<ProductFormPage />} />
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
        </Route>



        {/* Khu vực Customer */}
        <Route path="/customer" element={<CustomerLayout />}>
          <Route index element={<Navigate to="/customer/profile" replace />} />
          <Route path="profile" element={<CustomerProfilePage />} />
          <Route path="rewards" element={<CustomerRewardsPage />} />
          <Route path="history" element={<CustomerWalletHistoryPage />} />
          <Route path="promotions" element={<CustomerPromotionsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;