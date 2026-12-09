import { useEffect, useState } from 'react';
import {
  Wallet,
  User,
  Lock,
  Save,
  CheckCircle,
  Copy,
  Check,
  Coins,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import customerApi from '../../api/customerApi';
import '../admin/ProductPages.css';
import './CustomerPages.css';

export default function CustomerProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [infoForm, setInfoForm] = useState({ fullName: '', phone: '' });
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoMsg, setInfoMsg] = useState({ type: '', text: '' });

  const [walletInput, setWalletInput] = useState('');
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletMsg, setWalletMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);

  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passLoading, setPassLoading] = useState(false);
  const [passMsg, setPassMsg] = useState({ type: '', text: '' });

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await customerApi.getProfile();
      const data = res.data?.data || res.data;
      setProfile(data);
      setInfoForm({
        fullName: data.fullName || '',
        phone: data.phone || data.phoneNumber || '',
      });
      setWalletInput(data.walletAddress || '');
    } catch (err) {
      console.error('Lỗi tải hồ sơ khách hàng:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    setInfoMsg({ type: '', text: '' });

    const cleanName = infoForm.fullName.trim();
    const cleanPhone = infoForm.phone.trim();

    if (!cleanName) {
      setInfoMsg({ type: 'error', text: 'Họ và tên không được để trống.' });
      return;
    }
    if (cleanPhone && !/^(03|05|07|08|09)\d{8}$/.test(cleanPhone)) {
      setInfoMsg({ type: 'error', text: 'Số điện thoại phải gồm 10 chữ số hợp lệ.' });
      return;
    }

    setInfoLoading(true);
    try {
      await customerApi.updateProfile({ fullName: cleanName, phone: cleanPhone });
      setInfoMsg({ type: 'success', text: 'Cập nhật thông tin cá nhân thành công!' });

      try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...stored, fullName: cleanName }));
      } catch {
        // Bỏ qua nếu không parse được
      }
      loadProfile();
    } catch (err) {
      setInfoMsg({
        type: 'error',
        text: err.response?.data?.message || 'Cập nhật thông tin thất bại!',
      });
    } finally {
      setInfoLoading(false);
    }
  };

  // Tự động khởi tạo địa chỉ ví Ethereum/Hardhat mới cho khách hàng chưa có MetaMask
  const handleGenerateNewWallet = () => {
    setWalletMsg({ type: '', text: '' });
    const bytes = new Uint8Array(20);
    window.crypto.getRandomValues(bytes);
    const randomAddress =
      '0x' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

    setWalletInput(randomAddress);
    setWalletMsg({
      type: 'success',
      text: 'Đã khởi tạo địa chỉ ví Blockchain mới cho tài khoản! Bấm "Lưu liên kết ví" để hoàn tất.',
    });
  };

  const handleConnectMetaMask = async () => {
    setWalletMsg({ type: '', text: '' });
    if (!window.ethereum) {
      setWalletMsg({
        type: 'error',
        text: 'Trình duyệt chưa cài đặt MetaMask. Bạn có thể bấm "Tạo ví mới tự động" ngay bên cạnh để khởi tạo ví nhanh.',
      });
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (accounts && accounts[0]) {
        setWalletInput(accounts[0]);
        setWalletMsg({
          type: 'success',
          text: 'Đã lấy địa chỉ từ MetaMask! Bấm "Lưu liên kết ví" để xác nhận.',
        });
      }
    } catch {
      setWalletMsg({ type: 'error', text: 'Bạn đã hủy yêu cầu kết nối ví MetaMask.' });
    }
  };

  const handleSaveWallet = async (e) => {
    e.preventDefault();
    setWalletMsg({ type: '', text: '' });

    const cleanAddr = walletInput.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(cleanAddr)) {
      setWalletMsg({
        type: 'error',
        text: 'Địa chỉ ví Ethereum/Hardhat không hợp lệ (phải bắt đầu bằng 0x và dài 42 ký tự).',
      });
      return;
    }

    setWalletLoading(true);
    try {
      await customerApi.linkWallet({ walletAddress: cleanAddr });
      setWalletMsg({
        type: 'success',
        text: 'Liên kết ví Blockchain thành công! Bạn đã sẵn sàng nhận điểm thưởng on-chain.',
      });
      loadProfile();
    } catch (err) {
      setWalletMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Liên kết ví thất bại! Địa chỉ ví này có thể đã được liên kết với tài khoản khác.',
      });
    } finally {
      setWalletLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMsg({ type: '', text: '' });

    if (passForm.newPassword.length < 6) {
      setPassMsg({ type: 'error', text: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassMsg({ type: 'error', text: 'Xác nhận mật khẩu mới không trùng khớp.' });
      return;
    }

    setPassLoading(true);
    try {
      await customerApi.changePassword({
        oldPassword: passForm.currentPassword,
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword,
      });
      setPassMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPassMsg({
        type: 'error',
        text: err.response?.data?.message || 'Mật khẩu hiện tại không chính xác!',
      });
    } finally {
      setPassLoading(false);
    }
  };

  const handleCopyWallet = () => {
    if (!profile?.walletAddress) return;
    navigator.clipboard.writeText(profile.walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderAlert = (msg) => {
    if (!msg.text) return null;
    const isErr = msg.type === 'error';
    return (
      <div className={`cust-alert ${isErr ? 'error' : 'success'}`}>
        {isErr ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
        <span>{msg.text}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="white-card" style={{ textAlign: 'center', padding: '40px', color: '#8c7a6b' }}>
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  const points = profile?.totalPoint ?? profile?.pointBalance ?? profile?.points ?? 0;

  return (
    <div>
      <div className="page-top-bar" style={{ alignItems: 'center' }}>
        <div>
          <h2 className="page-heading">Tài khoản & Ví Blockchain</h2>
          <p className="page-subtext">
            Quản lý thông tin thành viên, bảo mật tài khoản và liên kết địa chỉ ví nhận điểm thưởng.
          </p>
        </div>

        <div className="cust-points-card">
          <div className="cust-points-icon">
            <Coins size={22} />
          </div>
          <div>
            <div className="cust-points-label">Số dư điểm hiện tại</div>
            <div className="cust-points-value">
              {Number(points).toLocaleString('vi-VN')} điểm
            </div>
          </div>
        </div>
      </div>

      {/* Khu vực 1: Liên kết ví Blockchain */}
      <div className="white-card" style={{ marginBottom: '22px' }}>
        <div className="cust-card-header">
          <div className="cust-card-title-group">
            <Wallet size={20} color="#c68b2c" />
            <h3 className="cust-card-title">Liên kết ví Blockchain</h3>
          </div>

          {profile?.walletAddress ? (
            <span className="cust-badge-linked">
              <ShieldCheck size={15} /> Đã liên kết ví
            </span>
          ) : (
            <span className="cust-badge-unlinked">Chưa liên kết ví</span>
          )}
        </div>

        <p className="cust-card-desc">
          Mỗi tài khoản khách hàng được liên kết duy nhất với một địa chỉ ví Ethereum/Hardhat để ghi nhận minh bạch lịch sử tích điểm và đổi quà trên Smart Contract.
        </p>

        {renderAlert(walletMsg)}

        {profile?.walletAddress && (
          <div className="cust-wallet-box">
            <div>
              <div className="cust-wallet-caption">Địa chỉ ví đang liên kết:</div>
              <div className="cust-wallet-addr">{profile.walletAddress}</div>
            </div>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '6px 10px' }}
              onClick={handleCopyWallet}
              title="Sao chép địa chỉ ví"
            >
              {copied ? <Check size={15} color="#2e7d32" /> : <Copy size={15} />}
            </button>
          </div>
        )}

        <form onSubmit={handleSaveWallet}>
          <div className="cust-form-group">
            <label className="cust-label">
              Địa chỉ ví (0x...) <span className="cust-required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              style={{ fontFamily: 'monospace' }}
              placeholder="VD: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
              required
            />
          </div>

          <div className="cust-btn-row">
            <button type="submit" className="btn-gold" disabled={walletLoading}>
              <Save size={16} /> {walletLoading ? 'Đang xác thực...' : 'Lưu liên kết ví'}
            </button>
            <button type="button" className="btn-outline" onClick={handleGenerateNewWallet}>
              <Sparkles size={16} /> Tạo ví mới tự động
            </button>
            <button type="button" className="btn-outline" onClick={handleConnectMetaMask}>
              <Wallet size={16} /> Lấy địa chỉ từ MetaMask
            </button>
          </div>
        </form>
      </div>

      {/* Khu vực 2: Thông tin cá nhân & Đổi mật khẩu */}
      <div className="cust-two-col-grid">
        <div className="white-card">
          <div className="cust-card-title-group" style={{ marginBottom: '16px' }}>
            <User size={20} color="#c68b2c" />
            <h3 className="cust-card-title">Thông tin cá nhân</h3>
          </div>

          {renderAlert(infoMsg)}

          <form onSubmit={handleUpdateInfo}>
            <div className="cust-form-group">
              <label className="cust-label">Email</label>
              <input
                type="email"
                className="form-control cust-input-disabled"
                value={profile?.email || ''}
                disabled
              />
            </div>

            <div className="cust-form-group">
              <label className="cust-label">
                Họ và tên <span className="cust-required">*</span>
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Nhập họ và tên"
                value={infoForm.fullName}
                onChange={(e) => setInfoForm({ ...infoForm, fullName: e.target.value })}
                required
              />
            </div>

            <div className="cust-form-group-lg">
              <label className="cust-label">Số điện thoại</label>
              <input
                type="text"
                maxLength={10}
                className="form-control"
                placeholder="VD: 0987654321"
                value={infoForm.phone}
                onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
              />
            </div>

            <button type="submit" className="btn-gold" disabled={infoLoading}>
              <Save size={16} /> {infoLoading ? 'Đang lưu...' : 'Lưu thông tin'}
            </button>
          </form>
        </div>

        <div className="white-card">
          <div className="cust-card-title-group" style={{ marginBottom: '16px' }}>
            <Lock size={20} color="#c68b2c" />
            <h3 className="cust-card-title">Đổi mật khẩu</h3>
          </div>

          {renderAlert(passMsg)}

          <form onSubmit={handleChangePassword}>
            <div className="cust-form-group">
              <label className="cust-label">
                Mật khẩu hiện tại <span className="cust-required">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Nhập mật khẩu hiện tại"
                value={passForm.currentPassword}
                onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                required
              />
            </div>

            <div className="cust-form-group">
              <label className="cust-label">
                Mật khẩu mới <span className="cust-required">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                value={passForm.newPassword}
                onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                required
              />
            </div>

            <div className="cust-form-group-lg">
              <label className="cust-label">
                Xác nhận mật khẩu mới <span className="cust-required">*</span>
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Nhập lại mật khẩu mới"
                value={passForm.confirmPassword}
                onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn-gold" disabled={passLoading}>
              <Lock size={16} /> {passLoading ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}