import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Edit3, Plus, TrendingUp, Coins, Check } from 'lucide-react';
import { AnimatedMoney, GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { StockHolding, StockTransactionItem, TxType } from '../types';
import { apiFetch } from '../lib/api';
import { formatIDR, formatIndonesianDate } from '../lib/format';

interface StocksPageProps {
  onOpenTxModal: (type?: TxType) => void;
  refreshTrigger: number;
  onDataChanged: () => Promise<void>;
}

export function StocksPage({ onOpenTxModal, refreshTrigger, onDataChanged }: StocksPageProps) {
  const [holdings, setHoldings] = useState<StockHolding[]>([]);
  const [transactions, setTransactions] = useState<StockTransactionItem[]>([]);
  const [summary, setSummary] = useState({
    totalInvested: 0,
    totalMarketValue: 0,
    totalDividends: 0,
    unrealizedProfit: 0,
    profitPercent: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  const loadStocks = async () => {
    const res = await apiFetch('/api/stocks');
    setHoldings(res.holdings || []);
    setTransactions(res.transactions || []);
    setSummary(
      res.summary || {
        totalInvested: 0,
        totalMarketValue: 0,
        totalDividends: 0,
        unrealizedProfit: 0,
        profitPercent: 0,
      }
    );
  };

  useEffect(() => {
    loadStocks();
  }, [refreshTrigger]);

  const handleSavePrice = async (id: number) => {
    const val = Number(priceDraft);
    if (!val || val <= 0) return;
    await apiFetch(`/api/stocks/holdings/${id}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ currentPrice: val }),
    });
    setEditingId(null);
    await Promise.all([loadStocks(), onDataChanged()]);
  };

  const isGain = summary.unrealizedProfit >= 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white">
            Portofolio Saham
          </h1>
          <p className="text-xs sm:text-sm text-[#4B6584] dark:text-sky-200/75">
            Catatan tabungan saham, jumlah lot, perkembangan nilai investasi, dan riwayat dividen Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <RippleButton variant="glass" size="sm" onClick={() => onOpenTxModal('stock_dividend')}>
            <Coins className="w-4 h-4" />
            Catat Dividen
          </RippleButton>
          <RippleButton variant="primary" size="sm" onClick={() => onOpenTxModal('stock_buy')}>
            <Plus className="w-4 h-4" />
            Nabung Saham
          </RippleButton>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassPanel strong className="p-5">
          <p className="text-xs text-[#4B6584] dark:text-sky-200/75 font-semibold">Total Modal Saham</p>
          <p className="text-2xl font-extrabold text-[#005BAE] dark:text-sky-300 mt-1">
            <AnimatedMoney value={summary.totalInvested} />
          </p>
        </GlassPanel>
        <GlassPanel strong className="p-5">
          <p className="text-xs text-[#4B6584] dark:text-sky-200/75 font-semibold">Nilai Portofolio Kini</p>
          <p className="text-2xl font-extrabold text-[#081F3D] dark:text-white mt-1">
            <AnimatedMoney value={summary.totalMarketValue} />
          </p>
        </GlassPanel>
        <GlassPanel strong className="p-5">
          <p className="text-xs text-[#4B6584] dark:text-sky-200/75 font-semibold">Selisih Nilai</p>
          <p className={`text-2xl font-extrabold mt-1 ${isGain ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
            {isGain ? '+' : ''}
            <AnimatedMoney value={summary.unrealizedProfit} />
          </p>
          <p className="text-xs font-num text-[#4B6584] dark:text-sky-200/75">
            {isGain ? '+' : ''}{summary.profitPercent.toFixed(2)}%
          </p>
        </GlassPanel>
        <GlassPanel strong className="p-5">
          <p className="text-xs text-[#4B6584] dark:text-sky-200/75 font-semibold">Dividen Diterima</p>
          <p className="text-2xl font-extrabold text-teal-600 dark:text-teal-300 mt-1">
            <AnimatedMoney value={summary.totalDividends} />
          </p>
        </GlassPanel>
      </div>

      {/* Holdings Grid */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display font-bold text-lg text-[#081F3D] dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#0060AF] dark:text-sky-300" />
            Daftar Saham Dimiliki
          </h2>
          <span className="text-xs text-[#4B6584] dark:text-sky-200/70">Klik ikon pensil untuk memperbarui harga terkini</span>
        </div>

        {holdings.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#4B6584] dark:text-sky-200/75">
            Belum ada saham yang tercatat. Klik tombol Nabung Saham di atas untuk mulai mencatat.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {holdings.map((h) => {
              const gain = h.unrealizedProfit >= 0;
              return (
                <motion.div
                  key={h.id}
                  whileHover={{ y: -2 }}
                  className="rounded-2xl p-4 bg-white/65 dark:bg-[#081530]/65 border border-sky-500/20 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#0052A3] to-[#0284C7] text-white font-extrabold text-xs">
                          {h.ticker}
                        </span>
                        <span className="text-xs font-semibold text-[#4B6584] dark:text-sky-200/75">{h.sector}</span>
                      </div>
                      <p className="font-bold text-sm text-[#081F3D] dark:text-white mt-1.5">{h.companyName}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold font-num ${
                        gain
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {gain ? '+' : ''}{h.profitPercent.toFixed(2)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs pt-2 border-t border-sky-500/10">
                    <div>
                      <p className="text-[#4B6584] dark:text-sky-200/70">Kepemilikan</p>
                      <p className="font-bold font-num whitespace-nowrap">{h.lots} Lot ({h.shares.toLocaleString('id-ID')} lbr)</p>
                    </div>
                    <div>
                      <p className="text-[#4B6584] dark:text-sky-200/70">Harga Rata-rata</p>
                      <p className="font-bold font-num whitespace-nowrap">{formatIDR(h.avgBuyPrice)}</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[#4B6584] dark:text-sky-200/70">Harga Kini</p>
                      {editingId === h.id ? (
                        <div className="flex items-center gap-1 mt-0.5">
                          <input
                            type="number"
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            className="w-20 px-1.5 py-0.5 rounded-lg glass-panel text-xs font-num"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePrice(h.id)}
                            className="p-1 rounded-lg bg-emerald-500 text-white cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="font-bold font-num">{formatIDR(h.currentPrice)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(h.id);
                              setPriceDraft(String(h.currentPrice));
                            }}
                            className="text-[#0060AF] dark:text-sky-300 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs pt-2 border-t border-sky-500/10">
                    <span className="whitespace-nowrap">Total Modal: <strong className="font-num">{formatIDR(h.totalInvested)}</strong></span>
                    <span className="whitespace-nowrap">Nilai Kini: <strong className="font-num text-[#005BAE] dark:text-sky-300">{formatIDR(h.marketValue)}</strong></span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </GlassPanel>

      {/* Stock Transactions Log */}
      <GlassPanel className="p-5 sm:p-6">
        <h2 className="font-display font-bold text-base sm:text-lg text-[#081F3D] dark:text-white mb-4">
          Riwayat Transaksi &amp; Dividen Saham
        </h2>
        <div className="space-y-2.5">
          {transactions.length === 0 ? (
            <p className="text-xs text-[#4B6584] dark:text-sky-200/75 py-4 text-center">Belum ada transaksi saham.</p>
          ) : (
            transactions.map((st) => {
              const actionLabel = st.action === 'BUY' ? 'Beli' : st.action === 'SELL' ? 'Jual' : 'Dividen';
              return (
                <div
                  key={st.id}
                  className="p-3.5 rounded-2xl bg-white/60 dark:bg-[#081530]/65 border border-sky-500/15 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-[#005BAE] dark:text-sky-300">{actionLabel}</span>
                      <span className="font-bold text-sm">{st.ticker}</span>
                      {st.action !== 'DIVIDEND' && (
                        <span className="font-num text-[#4B6584] dark:text-sky-200/80">
                          {st.lots} Lot ({formatIDR(st.price_per_share)}/lbr)
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-num text-[#4B6584] dark:text-sky-200/75 mt-0.5">
                      {formatIndonesianDate(st.tx_date)} • {st.tx_time.slice(0, 5)} · {st.wallet_name}
                    </p>
                  </div>
                  <div className="font-num font-extrabold text-sm text-[#081F3D] dark:text-white">
                    {formatIDR(st.net_amount)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </GlassPanel>
    </div>
  );
}
