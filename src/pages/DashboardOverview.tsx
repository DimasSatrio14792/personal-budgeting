import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  Bike,
  Car,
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
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { DashboardPayload, ThemeMode, TxType } from '../types';
import { AppTab } from './AppShell';
import { AnimatedMoney, GlassPanel, ThemeToggleButton, useClickRipple } from '../components/ui/GlassPrimitives';
import { CardCarousel } from '../components/cards/CardCarousel';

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
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className="relative overflow-hidden flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-sky-50/80 dark:bg-white/6 border border-sky-500/15 dark:border-white/12 hover:border-sky-500/40 dark:hover:border-white/30 transition-colors cursor-pointer"
    >
      {rippleNodes}
      <div className="w-9 h-9 rounded-xl bg-sky-500/10 dark:bg-white/10 flex items-center justify-center text-[#081F3D] dark:text-white shrink-0">
        <Icon className="w-5 h-5 stroke-[1.8]" />
      </div>
      <span className="text-[11px] sm:text-xs font-semibold text-[#0A2540] dark:text-zinc-100 text-center leading-tight">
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
      className="relative overflow-hidden h-full flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-sky-50/80 dark:bg-white/6 border border-sky-500/15 dark:border-white/12 hover:border-sky-500/40 dark:hover:border-white/30 transition-colors cursor-pointer"
    >
      {rippleNodes}
      <div className="w-11 h-11 rounded-full bg-sky-500/12 dark:bg-white/12 flex items-center justify-center text-[#005BAE] dark:text-white shrink-0">
        <Icon className="w-5 h-5 stroke-[1.8]" />
      </div>
      <span className="text-xs font-semibold text-[#0A2540] dark:text-zinc-100 text-center leading-tight">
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

  return (
    <div className="max-w-4xl mx-auto">
      <GlassPanel strong className="overflow-hidden rounded-[24px] sm:rounded-[30px]">
        {/* Top Atmospheric Hero Zone (greeting + total balance + centered peeking cards) */}
        <div className="kb-hero-surface px-4 sm:px-7 pt-4 sm:pt-5 pb-5 sm:pb-6 text-white space-y-4 sm:space-y-5 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-white/10 blur-3xl" />

          {/* Greeting Row */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center font-bold text-xs sm:text-sm text-white shrink-0">
                {initials || 'PB'}
              </div>
              <h1 className="font-display text-base sm:text-xl font-bold tracking-tight text-white leading-snug">
                Good Morning, {data.user.fullName}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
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

          {/* Total Balance Row */}
          <div className="relative z-10 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-xs text-white/80">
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
              <div className="text-3xl sm:text-4xl font-bold tracking-tight text-white mt-0.5 truncate">
                {hideTotalBalance ? (
                  <span className="font-num tracking-wide">Rp ••••••••</span>
                ) : (
                  <AnimatedMoney value={summary.netWorth} />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('wallets')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-[11px] sm:text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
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

        {/* Lower Section: Menu Utama (Quick Actions) + Kategori 3 Columns */}
        <div className="px-4 sm:px-7 py-6 space-y-6">
          {/* Quick Actions 4x2 Grid */}
          <div className="space-y-3">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#08203E] dark:text-white">
              Menu Utama
            </h2>
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              <QuickActionTile icon={ArrowRightLeft} label="Transfer" onClick={() => onOpenTxModal('transfer')} />
              <QuickActionTile icon={ArrowDownLeft} label="Pemasukan" onClick={() => onOpenTxModal('income')} />
              <QuickActionTile icon={TrendingUp} label="Saham" onClick={() => onNavigateTab('stocks')} />
              <QuickActionTile icon={Receipt} label="Pengeluaran" onClick={() => onOpenTxModal('expense')} />
              <QuickActionTile icon={FileText} label="Riwayat" onClick={() => onNavigateTab('transactions')} />
              <QuickActionTile icon={Bike} label="Servis Motor" onClick={() => onNavigateTab('service_motor')} />
              <QuickActionTile icon={Car} label="Servis Mobil" onClick={() => onNavigateTab('service_mobil')} />
              <QuickActionTile icon={PieChart} label="Anggaran" onClick={() => onNavigateTab('budgets')} />
            </div>
          </div>

          {/* Kategori 3 Columns Flowing Downward */}
          <div className="space-y-3 pt-2 border-t border-sky-500/12 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#08203E] dark:text-white">
                Kategori
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="text-xs font-semibold text-[#0060AF] dark:text-zinc-300 hover:underline cursor-pointer"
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
        </div>
      </GlassPanel>
    </div>
  );
}
