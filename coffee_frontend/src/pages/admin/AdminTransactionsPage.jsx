import { useEffect, useState } from 'react';
import {
  RefreshCw,
  Search,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  X,
  Coins,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { transactionApi } from '../../api/transactionApi';
import { shortenHash, formatDateTime } from '../../utils/format';

function getTxPoints(tx) {
  return Number(tx?.points ?? tx?.point ?? tx?.totalPoint ?? tx?.pointAmount ?? 0);
}

function formatTxTime(tx) {
  const raw =
    tx?.createdAt ||
    tx?.transactionDate ||
    tx?.timestamp ||
    tx?.updatedAt ||
    null;

  if (!raw) return '—';

  // Nếu chuỗi có đuôi 'Z' (giờ local bị gắn nhầm UTC), bỏ 'Z' đi để không bị cộng thêm 7 tiếng
  const cleaned = typeof raw === 'string' ? raw.replace(/Z$/i, '') : raw;
  const d = new Date(cleaned);
  if (Number.isNaN(d.getTime())) {
    return typeof formatDateTime === 'function' ? formatDateTime(raw) : '—';
  }

  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchHash, setSearchHash] = useState('');
  const [verifyData, setVerifyData] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      const res = await transactionApi.getAll(params);
      const payload = res?.data?.data ?? res?.data ?? res;
      const list = Array.isArray(payload)
        ? payload
        : payload?.transactions ||
          payload?.items ||
          payload?.rows ||
          payload?.data ||
          [];
      setTransactions(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error(err?.message || 'Không thể tải danh sách giao dịch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [statusFilter, typeFilter]);

  const handleVerifyHash = async (txHash) => {
    if (!txHash) {
      toast.error('Giao dịch này chưa có mã biên lai để đối soát');
      return;
    }
    setVerifying(true);
    try {
      const res = await transactionApi.getByHash(txHash);
      setVerifyData(res?.data || res);
    } catch (err) {
      toast.error(err?.message || 'Không tìm thấy dữ liệu đối soát');
    } finally {
      setVerifying(false);
    }
  };

  const handleRetry = async (tx) => {
    const confirm = await Swal.fire({
      title: 'Gửi lại giao dịch điểm?',
      text: `Hệ thống sẽ thực hiện đồng bộ lại ${getTxPoints(tx)} điểm cho giao dịch này.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#D97706',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Xác nhận gửi lại',
      cancelButtonText: 'Hủy',
    });
    if (!confirm.isConfirmed) return;

    setRetryingId(tx.id);
    try {
      await transactionApi.retry(tx.id);
      toast.success('Đã gửi lại và đồng bộ điểm thành công');
      fetchTransactions();
    } catch (err) {
      toast.error(err?.message || 'Gửi lại giao dịch thất bại');
    } finally {
      setRetryingId(null);
    }
  };

  const filteredList = (Array.isArray(transactions) ? transactions : []).filter((item) => {
    if (!searchHash.trim()) return true;
    const keyword = searchHash.toLowerCase();
    return (
      item.txHash?.toLowerCase().includes(keyword) ||
      item.customerName?.toLowerCase().includes(keyword) ||
      String(item.referenceCode || '').toLowerCase().includes(keyword)
    );
  });

  const totalPoints = transactions
    .filter((t) => t.status === 'SUCCESS')
    .reduce((sum, t) => sum + getTxPoints(t), 0);
  const successCount = transactions.filter((t) => t.status === 'SUCCESS').length;
  const failedCount = transactions.filter((t) => t.status === 'FAILED').length;

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn tất
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" /> Đang xử lý
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5" /> Lỗi đồng bộ
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 text-[#2C1810]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#3E2723]">Giám sát & Đối soát Giao dịch Điểm</h1>
          <p className="text-sm text-[#795548] mt-1">
            Theo dõi lịch sử phát hành, đổi thưởng và xác thực minh bạch sổ cái
          </p>
        </div>
        <button
          onClick={fetchTransactions}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E6DCD3] text-sm font-medium text-[#3E2723] hover:bg-[#F5EFEA] transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới dữ liệu
        </button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#EFE6DD] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-[#795548]">Tổng điểm đã xác thực</p>
            <p className="text-2xl font-bold text-[#3E2723] mt-1">
              {totalPoints.toLocaleString('vi-VN')} PTS
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Coins className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6DD] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-[#795548]">Giao dịch thành công</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{successCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6DD] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm text-[#795548]">Giao dịch cần xử lý lại</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{failedCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#EFE6DD] shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8D6E63] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo mã biên lai (0x...), khách hàng hoặc mã đơn..."
            value={searchHash}
            onChange={(e) => setSearchHash(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E6DCD3] bg-[#FDFBF7] text-sm focus:outline-none focus:border-amber-600"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[#E6DCD3] bg-[#FDFBF7] text-sm text-[#3E2723] focus:outline-none focus:border-amber-600"
        >
          <option value="">Tất cả loại giao dịch</option>
          <option value="EARN">Tích điểm (EARN)</option>
          <option value="REDEEM">Đổi quà (REDEEM)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[#E6DCD3] bg-[#FDFBF7] text-sm text-[#3E2723] focus:outline-none focus:border-amber-600"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="SUCCESS">Hoàn tất (SUCCESS)</option>
          <option value="PENDING">Đang xử lý (PENDING)</option>
          <option value="FAILED">Lỗi đồng bộ (FAILED)</option>
        </select>
      </div>

      {/* Main Content + Verification Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table */}
        <div className={`${verifyData ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white rounded-2xl border border-[#EFE6DD] shadow-sm overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F1EB] text-[#5D4037] text-xs uppercase tracking-wider border-b border-[#EFE6DD]">
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Khách hàng</th>
                  <th className="py-3.5 px-4">Loại</th>
                  <th className="py-3.5 px-4">Số điểm</th>
                  <th className="py-3.5 px-4">Mã biên lai</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE4] text-sm">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-[#8D6E63]">
                      Đang tải dữ liệu giao dịch...
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-[#8D6E63]">
                      Không có giao dịch nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FDF9F5] transition">
                      <td className="py-3.5 px-4 text-xs text-[#6D4C41] whitespace-nowrap">
                        {formatTxTime(tx)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#3E2723]">
                        {tx.customerName || 'Khách hàng thành viên'}
                      </td>
                      <td className="py-3.5 px-4">
                        {tx.type === 'EARN' ? (
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-100 text-emerald-800">
                            EARN
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-sky-100 text-sky-800">
                            REDEEM
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                        <span className={tx.type === 'EARN' ? 'text-emerald-700' : 'text-amber-700'}>
                          {tx.type === 'EARN' ? `+${getTxPoints(tx)}` : `-${getTxPoints(tx)}`} PTS
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {tx.txHash ? (
                          <button
                            onClick={() => handleVerifyHash(tx.txHash)}
                            className="inline-flex items-center gap-1 font-mono text-xs text-amber-700 hover:text-amber-900 underline cursor-pointer"
                          >
                            {shortenHash(tx.txHash)}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">Chưa phát hành</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{renderStatusBadge(tx.status)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {tx.status === 'FAILED' ? (
                          <button
                            disabled={retryingId === tx.id}
                            onClick={() => handleRetry(tx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${retryingId === tx.id ? 'animate-spin' : ''}`} />
                            {retryingId === tx.id ? 'Đang gửi...' : 'Gửi lại'}
                          </button>
                        ) : tx.txHash ? (
                          <button
                            onClick={() => handleVerifyHash(tx.txHash)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E6DCD3] hover:bg-[#F5EFEA] text-xs font-medium text-[#3E2723] cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Đối soát
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* On-chain Verification Drawer */}
        {verifyData && (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-md p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between border-b border-[#EFE6DD] pb-3">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <ShieldCheck className="w-5 h-5" />
                <span>Đối soát Xác thực</span>
              </div>
              <button
                onClick={() => setVerifyData(null)}
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {verifying ? (
              <p className="text-sm text-[#795548] py-4 text-center">Đang kiểm tra biên lai...</p>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-800 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Dữ liệu khớp với biên lai xác thực</span>
                </div>

                <div className="space-y-2 pt-1">
                  <div>
                    <p className="text-xs text-[#8D6E63]">Mã biên lai công khai</p>
                    <p className="font-mono text-xs break-all bg-[#FDFBF7] p-2 rounded-lg border border-[#EFE6DD] mt-0.5">
                      {verifyData.txHash || verifyData.transaction?.txHash}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-[#FDFBF7] border border-[#EFE6DD]">
                      <p className="text-xs text-[#8D6E63]">Điểm ghi nhận</p>
                      <p className="font-bold text-[#3E2723] mt-0.5">
                        {getTxPoints(verifyData.transaction || verifyData)} PTS
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#FDFBF7] border border-[#EFE6DD]">
                      <p className="text-xs text-[#8D6E63]">Trạng thái xác nhận</p>
                      <p className="font-bold text-emerald-700 mt-0.5">Đã xác thực</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-[#8D6E63]">Thời điểm ghi nhận</p>
                    <p className="text-xs font-medium text-[#3E2723] mt-0.5">
                      {formatTxTime(verifyData.transaction || verifyData)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}