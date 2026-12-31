import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Bike,
  Car,
  ChevronRight,
  Droplets,
  Eye,
  EyeOff,
  FileText,
  Fuel,
  LogOut,
  PieChart,
  Plus,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { DashboardPayload, ThemeMode, TxType } from '../types';
import { AppTab } from './AppShell';
import { AnimatedMoney, GlassPanel, ThemeToggleButton, useClickRipple } from '../components/ui/GlassPrimitives';
import { CardCarousel } from '../components/cards/CardCarousel';
import { formatIDR } from '../lib/format';

interface DashboardOverviewProps {
  data: DashboardPayload;
  theme: ThemeMode;
  onToggleTheme: (target?: ThemeMode) => void;
  onRefresh: () => Promise<void>;
  onOpenTxModal: (type?: TxType, walletId?: number) => void;
  onNavigateTab: (tab: AppTab) => void;
  onSignOut?: () => Promise<void>;
}

function QuickActionTile({
  icon: Icon,
  label,
  tone = 'blue',
  onClick,
}: {
  icon: any;
  label: string;
  tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
  onClick: () => void;
}) {
  const { triggerRipple, rippleNodes } = useClickRipple();

  const toneClasses: Record<string, string> = {
    blue: 'bg-blue-500/12 text-[#0059B8] dark:bg-sky-400/12 dark:text-sky-300',
    emerald: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/12 dark:text-emerald-300',
    amber: 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/12 dark:text-amber-300',
    rose: 'bg-rose-500/12 text-rose-600 dark:bg-rose-400/12 dark:text-rose-300',
    violet: 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/12 dark:text-indigo-300',
  };

  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className="relative overflow-hidden flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-blue-500/35 dark:hover:border-white/25 transition-colors cursor-pointer"
    >
      {rippleNodes}
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${toneClasses[tone]}`}>
        <Icon className="w-5 h-5 stroke-[1.9]" />
      </div>
      <span className="text-[11px] sm:text-xs font-semibold text-[#0B1527] dark:text-zinc-100 text-center leading-tight">
        {label}
      </span>
    </motion.button>
  );
}

function CategoryGridItem({
  icon: Icon,
  label,
  onClick,
}: {
  icon: any;
  label: string;
  onClick: () => void;
}) {
  const { triggerRipple, rippleNodes } = useClickRipple();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      whileHover={{ y: -2 }}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className="relative overflow-hidden h-full flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-blue-500/35 dark:hover:border-white/25 transition-colors cursor-pointer"
    >
      {rippleNodes}
      <div className="w-11 h-11 rounded-2xl bg-blue-500/10 dark:bg-white/10 flex items-center justify-center text-[#0059B8] dark:text-white shrink-0">
        <Icon className="w-5 h-5 stroke-[1.8]" />
      </div>
      <span className="text-xs font-semibold text-[#0B1527] dark:text-zinc-100 text-center leading-tight">
        {label}
      </span>
    </motion.button>
  );
}

export function DashboardOverview({
  data,
  theme,
  onToggleTheme,
  onOpenTxModal,
  onNavigateTab,
  onSignOut,
}: DashboardOverviewProps) {
  const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);
  const [hideTotalBalance, setHideTotalBalance] = useState(false);

  const { summary } = data;
  const initials = data.user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const pulseBars = useMemo(() => {
    const slice = (data.dailySeries || []).slice(-7);
    const maxVal = Math.max(
      1,
      ...slice.map((d) => Math.max(d.inflow || 0, d.outflow || 0))
    );
    return slice.map((d) => ({
      label: d.label.slice(0, 2),
      inPct: Math.max(10, Math.round(((d.inflow || 0) / maxVal) * 100)),
      outPct: Math.max(10, Math.round(((d.outflow || 0) / maxVal) * 100)),
      inflow: d.inflow || 0,
      outflow: d.outflow || 0,
    }));
  }, [data.dailySeries]);

  const clampedSavingsRate = Math.max(0, Math.min(100, Math.round(summary.savingsRate || 0)));
  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (clampedSavingsRate / 100) * ringCircumference;
  const primaryGoal = data.goals?.[0];
  const primaryGoalPct = primaryGoal
    ? Math.min(100, Math.round((primaryGoal.current_amount / Math.max(1, primaryGoal.target_amount)) * 100))
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top Bento Hero Card */}
      <GlassPanel strong className="overflow-hidden rounded-[26px] sm:rounded-[32px]">
        <div className="kb-hero-surface px-4 sm:px-7 pt-4 sm:pt-5 pb-5 sm:pb-6 text-white space-y-4 sm:space-y-5 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/10 blur-3xl" />

          {/* Greeting Row */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/18 backdrop-blur-md border border-white/30 flex items-center justify-center font-bold text-xs sm:text-sm text-white shrink-0">
                {initials || 'PB'}
              </div>
              <h1 className="font-display text-base sm:text-xl font-bold tracking-tight text-white leading-snug truncate">
                Good Morning, {data.user.fullName}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTxModal('expense')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/16 hover:bg-white/25 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Catat Cepat
              </button>
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} compact />
              <button
                type="button"
                onClick={() => onNavigateTab('settings')}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                title="Pengaturan"
              >
                <Settings className="w-4 h-4" />
              </button>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="hidden sm:flex w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md items-center justify-center transition-colors cursor-pointer"
                  title="Keluar"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Total Balance & Trending Delta Pills */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-white/80">
                <span>Total Saldo</span>
                <button
                  type="button"
                  onClick={() => setHideTotalBalance((s) => !s)}
                  className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
                  title={hideTotalBalance ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}
                >
                  {hideTotalBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-3xl sm:text-[40px] font-extrabold tracking-tight text-white leading-none truncate">
                {hideTotalBalance ? (
                  <span className="font-num tracking-wide">Rp ••••••••</span>
                ) : (
                  <AnimatedMoney value={summary.netWorth} />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[11px] font-semibold text-emerald-100">
                  <ArrowDownLeft className="w-3 h-3" />
                  +{formatIDR(summary.monthlyIncome, true)}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-400/20 border border-rose-300/30 text-[11px] font-semibold text-rose-100">
                  <ArrowUpRight className="w-3 h-3" />
                  -{formatIDR(summary.monthlyExpense, true)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('wallets')}
              className="self-start sm:self-end inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/16 hover:bg-white/25 backdrop-blur-md border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
            >
              Atur Kartu
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Horizontal Slideable Side-by-Side Cards */}
          <div className="relative z-10 pt-1">
            <CardCarousel
              wallets={data.wallets}
              stockHoldings={data.stockHoldings}
              stockSummary={{
                totalInvested: summary.totalStockInvested,
                totalMarketValue: summary.totalStockMarketValue,
                totalProfit: summary.totalStockProfit,
                profitPercent: summary.totalStockProfitPercent,
              }}
              monthlyStockTarget={data.user.monthlyStockTarget}
              monthlyStockSaving={summary.monthlyStockSaving}
              theme={theme}
              activeWalletFilterId={selectedWalletId}
              onSelectWalletFilter={setSelectedWalletId}
              onTransferWallet={(w) => onOpenTxModal('transfer', w.id)}
              onOpenStocks={() => onNavigateTab('stocks')}
              onQuickBuyStock={() => onOpenTxModal('stock_buy')}
            />
          </div>
        </div>
      </GlassPanel>

      {/* Trending Bento Insights Row: Cashflow Pulse + Savings Target Ring */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <GlassPanel strong className="md:col-span-7 p-4 sm:p-5 rounded-[24px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1527] dark:text-white">
              Arus Kas 7 Hari
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0059B8] dark:text-sky-300 hover:underline cursor-pointer"
            >
              Riwayat
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
            {pulseBars.map((bar, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 h-16">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${bar.inPct}%` }}
                    transition={{ duration: 0.45, delay: idx * 0.04 }}
                    className="w-2.5 sm:w-3 rounded-full bg-gradient-to-t from-blue-600 to-sky-400 dark:from-sky-500 dark:to-cyan-300"
                    title={`Masuk: ${formatIDR(bar.inflow)}`}
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${bar.outPct}%` }}
                    transition={{ duration: 0.45, delay: idx * 0.04 + 0.05 }}
                    className="w-2.5 sm:w-3 rounded-full bg-slate-300 dark:bg-white/20"
                    title={`Keluar: ${formatIDR(bar.outflow)}`}
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#52637A] dark:text-zinc-400">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] px-2.5 py-2">
              <span className="text-[10px] font-semibold text-[#52637A] dark:text-zinc-400 block">
                Masuk
              </span>
              <span className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {formatIDR(summary.monthlyIncome, true)}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] px-2.5 py-2">
              <span className="text-[10px] font-semibold text-[#52637A] dark:text-zinc-400 block">
                Keluar
              </span>
              <span className="text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400">
                {formatIDR(summary.monthlyExpense, true)}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] px-2.5 py-2">
              <span className="text-[10px] font-semibold text-[#52637A] dark:text-zinc-400 block">
                Saham
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#0059B8] dark:text-sky-300">
                {formatIDR(summary.monthlyStockSaving, true)}
              </span>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel strong className="md:col-span-5 p-4 sm:p-5 rounded-[24px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1527] dark:text-white">
              Target & Rasio Nabung
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('budgets')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0059B8] dark:text-sky-300 hover:underline cursor-pointer"
            >
              Forecast
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  strokeWidth="7"
                  fill="none"
                  className="stroke-slate-200 dark:stroke-white/10"
                />
                <circle
                  cx="38"
                  cy="38"
                  r={ringRadius}
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className={
                    theme === 'noir'
                      ? 'stroke-white transition-all duration-500'
                      : 'stroke-[#005EFF] dark:stroke-sky-400 transition-all duration-500'
                  }
                />
              </svg>
              <span className="absolute text-sm font-extrabold text-[#0B1527] dark:text-white">
                {clampedSavingsRate}%
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <span className="text-[11px] font-semibold text-[#52637A] dark:text-zinc-400 block">
                  Tabungan Bulan Ini
                </span>
                <span className="text-base font-bold text-[#0B1527] dark:text-white">
                  {formatIDR(Math.max(0, summary.monthlyIncome - summary.monthlyExpense), true)}
                </span>
              </div>
              {primaryGoal && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-[#0B1527] dark:text-zinc-200 truncate">
                      <Target className="w-3 h-3 text-[#0059B8] dark:text-sky-300 shrink-0" />
                      <span className="truncate">{primaryGoal.title}</span>
                    </span>
                    <span className="text-[#0059B8] dark:text-sky-300 shrink-0">{primaryGoalPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        theme === 'noir' ? 'bg-white' : 'bg-gradient-to-r from-[#0059B8] to-sky-400'
                      }`}
                      style={{ width: `${primaryGoalPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </GlassPanel>
      </div>

      {/* Bento Action & Category Dock */}
      <GlassPanel strong className="p-4 sm:p-6 rounded-[24px] sm:rounded-[28px] space-y-6">
        <div className="space-y-3">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1527] dark:text-white">
            Menu Utama
          </h2>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            <QuickActionTile icon={ArrowRightLeft} label="Transfer" tone="blue" onClick={() => onOpenTxModal('transfer')} />
            <QuickActionTile icon={ArrowDownLeft} label="Pemasukan" tone="emerald" onClick={() => onOpenTxModal('income')} />
            <QuickActionTile icon={TrendingUp} label="Saham" tone="violet" onClick={() => onNavigateTab('stocks')} />
            <QuickActionTile icon={Receipt} label="Pengeluaran" tone="rose" onClick={() => onOpenTxModal('expense')} />
            <QuickActionTile icon={FileText} label="Riwayat" tone="blue" onClick={() => onNavigateTab('transactions')} />
            <QuickActionTile icon={Bike} label="Servis Motor" tone="amber" onClick={() => onNavigateTab('service_motor')} />
            <QuickActionTile icon={Car} label="Servis Mobil" tone="amber" onClick={() => onNavigateTab('service_mobil')} />
            <QuickActionTile icon={PieChart} label="Anggaran" tone="violet" onClick={() => onNavigateTab('budgets')} />
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-200/70 dark:border-white/10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1527] dark:text-white">
              Kategori
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="text-xs font-semibold text-[#0059B8] dark:text-sky-300 hover:underline cursor-pointer"
            >
              Lihat Riwayat
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <CategoryGridItem icon={Utensils} label="Makan & Minum" onClick={() => onOpenTxModal('expense')} />
            <CategoryGridItem icon={Fuel} label="Transport & BBM" onClick={() => onOpenTxModal('expense')} />
            <CategoryGridItem icon={Zap} label="Tagihan & Data" onClick={() => onOpenTxModal('expense')} />
            <CategoryGridItem icon={ShoppingBag} label="Belanja" onClick={() => onOpenTxModal('expense')} />
            <CategoryGridItem icon={Droplets} label="Servis Motor" onClick={() => onOpenTxModal('service_motor')} />
            <CategoryGridItem icon={Car} label="Servis Mobil" onClick={() => onOpenTxModal('service_mobil')} />
          </div>
        </div>
      </GlassPanel>
    </div>
  );
}
