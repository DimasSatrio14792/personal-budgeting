import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Filter, Plus, Search, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { TransactionRecord, TxType, WalletCard } from '../types';
import { apiFetch, getStoredToken } from '../lib/api';
import { formatIDR, formatIndonesianDate, txTypeMeta } from '../lib/format';

interface TransactionsPageProps {
  wallets: WalletCard[];
  onOpenTxModal: (type?: TxType) => void;
  onDataChanged: () => Promise<void>;
}

const META_LABELS: Record<string, string> = {
  vehicleType: 'Jenis Kendaraan',
  vehicleName: 'Kendaraan',
  odometerKm: 'Jarak Tempuh',
  workshop: 'Bengkel',
  partsCost: 'Biaya Sparepart',
  laborCost: 'Biaya Jasa',
  items: 'Rincian',
  ticker: 'Emiten',
  companyName: 'Perusahaan',
  lots: 'Jumlah Lot',
  shares: 'Lembar Saham',
  pricePerShare: 'Harga per Lembar',
  brokerFee: 'Biaya Transaksi',
  paymentMethod: 'Metode Bayar',
  fuelType: 'Jenis BBM',
  liters: 'Liter',
};

function formatMetaValue(key: string, value: unknown): string {
  if (Array.isArray(value)) return value.join(', ');
  if (key === 'odometerKm') return `${Number(value).toLocaleString('id-ID')} km`;
  if (['partsCost', 'laborCost', 'pricePerShare', 'brokerFee'].includes(key)) {
    return formatIDR(Number(value));
  }
  return String(value);
}

export function TransactionsPage({ wallets, onOpenTxModal, onDataChanged }: TransactionsPageProps) {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [totals, setTotals] = useState({ count: 0, totalInflow: 0, totalOutflow: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [walletFilter, setWalletFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viaFilter, setViaFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (walletFilter) params.set('walletId', walletFilter);
      if (typeFilter !== 'all') params.set('txType', typeFilter);
      if (viaFilter !== 'all') params.set('recordedVia', viaFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const res = await apiFetch(`/api/transactions?${params.toString()}`);
      setTransactions(res.transactions || []);
      setTotals(res.totals || { count: 0, totalInflow: 0, totalOutflow: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [walletFilter, typeFilter, viaFilter, dateFrom, dateTo]);

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/transactions/${id}`, { method: 'DELETE' });
    await Promise.all([loadTransactions(), onDataChanged()]);
  };

  const handleExportCsv = async () => {
    const token = getStoredToken();
    const res = await fetch('/api/transactions/export/csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'personal-budgeting-riwayat.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white">
            Riwayat Transaksi
          </h1>
          <p className="text-xs sm:text-sm text-[#4B6584] dark:text-sky-200/75">
            Catatan lengkap pemasukan, pengeluaran, perawatan kendaraan, dan saham beserta waktu transaksi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <RippleButton variant="glass" size="sm" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            Unduh Laporan
          </RippleButton>
          <RippleButton variant="primary" size="sm" onClick={() => onOpenTxModal('expense')}>
            <Plus className="w-4 h-4" />
            Catat Baru
          </RippleButton>
        </div>
      </div>

      {/* Filters */}
      <GlassPanel className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4B6584] dark:text-sky-300/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadTransactions()}
              placeholder="Cari nama transaksi, toko, atau catatan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl glass-panel text-xs sm:text-sm outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
          >
            <option value="all" className="text-slate-900">Semua Jenis</option>
            <option value="income" className="text-slate-900">Pemasukan</option>
            <option value="expense" className="text-slate-900">Pengeluaran</option>
            <option value="service_motor" className="text-slate-900">Servis Motor</option>
            <option value="service_mobil" className="text-slate-900">Servis Mobil</option>
            <option value="stock_buy" className="text-slate-900">Nabung Saham</option>
            <option value="stock_sell" className="text-slate-900">Jual Saham</option>
            <option value="stock_dividend" className="text-slate-900">Dividen Saham</option>
            <option value="transfer" className="text-slate-900">Transfer Kartu</option>
          </select>

          <select
            value={walletFilter}
            onChange={(e) => setWalletFilter(e.target.value)}
            className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
          >
            <option value="" className="text-slate-900">Semua Kartu</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id} className="text-slate-900">
                {w.name}
              </option>
            ))}
          </select>

          <select
            value={viaFilter}
            onChange={(e) => setViaFilter(e.target.value)}
            className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
          >
            <option value="all" className="text-slate-900">Semua Pencatatan</option>
            <option value="manual" className="text-slate-900">Formulir</option>
            <option value="transfer" className="text-slate-900">Transfer</option>
            <option value="ai_auto" className="text-slate-900">Catatan Cepat</option>
          </select>

          <RippleButton variant="primary" size="sm" onClick={loadTransactions}>
            <Filter className="w-3.5 h-3.5" />
            Saring
          </RippleButton>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-sky-500/15 text-xs">
          <div className="space-y-1.5 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
            <span className="text-[#4B6584] dark:text-sky-200/75 block sm:inline">Rentang Tanggal:</span>
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl glass-panel font-num"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl glass-panel font-num"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-num">
            <span className="whitespace-nowrap">Jumlah: <strong>{totals.count}</strong></span>
            <span className="text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              Masuk: <strong>{formatIDR(totals.totalInflow)}</strong>
            </span>
            <span className="text-rose-600 dark:text-rose-400 whitespace-nowrap">
              Keluar &amp; Investasi: <strong>{formatIDR(totals.totalOutflow)}</strong>
            </span>
          </div>
        </div>
      </GlassPanel>

      {/* Ledger Rows */}
      <GlassPanel className="p-4 sm:p-5 space-y-2.5">
        {loading ? (
          <p className="py-10 text-center text-sm text-[#4B6584] dark:text-sky-200/75">Memuat riwayat transaksi...</p>
        ) : transactions.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#4B6584] dark:text-sky-200/75">
            Belum ada catatan transaksi yang sesuai pilihan Anda.
          </p>
        ) : (
          transactions.map((tx) => {
            const meta = txTypeMeta(tx.txType);
            const isOpen = expandedId === tx.id;
            const visibleMeta = Object.entries(tx.metadata || {}).filter(([k]) => k !== 'sourceText');
            return (
              <div
                key={tx.id}
                className="rounded-2xl bg-white/60 dark:bg-[#081530]/65 border border-sky-500/15 overflow-hidden"
              >
                <div
                  onClick={() => setExpandedId(isOpen ? null : tx.id)}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-sky-500/5 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-sm text-[#081F3D] dark:text-white">{tx.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/10 text-[#005BAE] dark:text-sky-300">
                        {tx.category}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B6584] dark:text-sky-200/75 font-num">
                      <span>{formatIndonesianDate(tx.txDate)} • {tx.txTime.slice(0, 5)}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#081F3D] dark:text-sky-100">{tx.walletName}</span>
                      {tx.targetWalletName && <span>→ {tx.targetWalletName}</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className={`text-sm sm:text-base font-extrabold font-num ${meta.amountClass}`}>
                      {meta.sign}
                      {formatIDR(tx.amount)}
                    </div>
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-4 pb-4 pt-3 border-t border-sky-500/10 text-xs space-y-2.5 bg-sky-50/40 dark:bg-[#061128]/60"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <span className="text-[#4B6584] dark:text-sky-200/70">Tempat / Sumber</span>
                          <p className="font-semibold mt-0.5">{tx.merchantOrSource || '-'}</p>
                        </div>
                        <div>
                          <span className="text-[#4B6584] dark:text-sky-200/70">Waktu Lengkap</span>
                          <p className="font-num font-semibold mt-0.5">
                            {formatIndonesianDate(tx.txDate)}, {tx.txTime}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#4B6584] dark:text-sky-200/70">Biaya Tambahan</span>
                          <p className="font-num font-semibold mt-0.5">{formatIDR(tx.feeAmount || 0)}</p>
                        </div>
                      </div>

                      {visibleMeta.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {visibleMeta.map(([k, v]) => (
                            <span key={k} className="px-2.5 py-1 rounded-xl glass-panel text-[11px] font-num">
                              <span className="text-[#4B6584] dark:text-sky-200/75">{META_LABELS[k] || k}:</span>{' '}
                              <strong>{formatMetaValue(k, v)}</strong>
                            </span>
                          ))}
                        </div>
                      )}

                      {tx.notes && <p className="text-[#4B6584] dark:text-sky-200/80">Keterangan: {tx.notes}</p>}

                      <div className="flex justify-end pt-1">
                        <RippleButton variant="danger" size="sm" onClick={() => handleDelete(tx.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus Catatan
                        </RippleButton>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </GlassPanel>
    </div>
  );
}
