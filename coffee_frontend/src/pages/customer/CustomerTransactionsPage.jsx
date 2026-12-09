import { useEffect, useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionApi } from '../../api/transactionApi';
import axiosClient from '../../api/axiosClient';
import { shortenHash, formatDateTime } from '../../utils/format';

export default function CustomerTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [txRes, profileRes] = await Promise.all([
          transactionApi.getAll(typeFilter ? { type: typeFilter } : {}),
          axiosClient.get('/customers/profile').catch(() => null),
        ]);
        const list = Array.isArray(txRes?.data) ? txRes.data : Array.isArray(txRes) ? txRes : [];
        setTransactions(list);
        if (profileRes) {
          setProfile(profileRes?.data || profileRes);
        }
      } catch (err) {
        toast.error(err?.message || 'Không thể tải lịch sử điểm');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [typeFilter]);

  const handleCopyWallet = () => {
    if (!profile?.walletAddress) return;
    navigator.clipboard.writeText(profile.walletAddress);
    setCopied(true);
    toast.success('Đã sao chép địa chỉ ví');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#2C1810] p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Hero Loyalty Card */}
        <div className="rounded-3xl bg-gradient-to-r from-[#3E2723] to-[#5D4037] text-white p-6 sm:p-8 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-amber-200 text-sm font-medium">Số dư điểm thành viên khả dụng</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {(profile?.totalPoint ?? 0).toLocaleString()} <span className="text-amber-400 text-xl">PTS</span>
            </h1>
            <p className="text-xs text-amber-100/80 pt-1">
              Mọi giao dịch tích điểm và đổi quà đều được ghi nhận minh bạch
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 space-y-2 min-w-[240px]">
            <div className="flex items-center gap-2 text-xs text-amber-200">
              <Wallet className="w-4 h-4" />
              <span>Ví nhận điểm đã liên kết</span>
            </div>
            {profile?.walletAddress ? (
              <div className="flex items-center justify-between gap-2 bg-black/20 px-3 py-2 rounded-xl">
                <span className="font-mono text-sm">{shortenHash(profile.walletAddress)}</span>
                <button
                  type="button"
                  onClick={handleCopyWallet}
                  className="text-amber-300 hover:text-white cursor-pointer"
                  title="Sao chép địa chỉ ví"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <p className="text-xs text-amber-100/80">Chưa liên kết ví cá nhân</p>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-lg font-bold text-[#3E2723]">Lịch sử giao dịch điểm</h2>
          <div className="inline-flex rounded-xl bg-[#F3ECE4] p-1">
            {[
              { label: 'Tất cả', value: '' },
              { label: 'Đã tích điểm', value: 'EARN' },
              { label: 'Đã đổi quà', value: 'REDEEM' },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setTypeFilter(tab.value)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                  typeFilter === tab.value
                    ? 'bg-white text-[#3E2723] shadow-sm'
                    : 'text-[#795548] hover:text-[#3E2723]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction List */}
        <div className="bg-white rounded-2xl border border-[#EFE6DD] shadow-sm divide-y divide-[#F3ECE4]">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#8D6E63]">Đang tải lịch sử điểm...</div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8D6E63]">Bạn chưa có giao dịch điểm nào.</div>
          ) : (
            transactions.map((tx, idx) => {
              const rawPoint = Number(tx?.point ?? tx?.points ?? 0);
              const absPoint = Math.abs(Number.isFinite(rawPoint) ? rawPoint : 0);
              const isEarn = String(tx?.type || '').toUpperCase() === 'EARN';

              return (
                <div
                  key={tx?.transactionId ?? tx?.id ?? idx}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FDF9F5] transition"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isEarn
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      {isEarn ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>

                    <div>
                      <p className="font-semibold text-[#3E2723]">
                        {isEarn ? 'Tích điểm từ đơn hàng' : 'Đổi điểm nhận quà tặng'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8D6E63] mt-1">
                        <span>{formatDateTime(tx?.createdAt)}</span>
                        {tx?.txHash && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[#5D4037]">Mã biên lai: {shortenHash(tx.txHash)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                    <span
                      className={`text-base font-bold ${
                        isEarn ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {isEarn ? `+${absPoint}` : `-${absPoint}`} PTS
                    </span>

                    {tx?.status === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác nhận
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                        <AlertCircle className="w-3.5 h-3.5" /> Đang chờ đồng bộ
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}