import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bike,
  Car,
  CreditCard,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PieChart,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { DashboardPayload, ThemeMode, TxType } from '../types';
import { RippleButton, ThemeToggleButton } from '../components/ui/GlassPrimitives';
import { BrandLogo } from '../components/ui/BrandLogo';
import { DashboardOverview } from './DashboardOverview';
import { TransactionsPage } from './TransactionsPage';
import { WalletsPage } from './WalletsPage';
import { StocksPage } from './StocksPage';
import { GaragePage } from './GaragePage';
import { BudgetsPage } from './BudgetsPage';
import { SettingsPage } from './SettingsPage';
import { TransactionModal } from '../components/modals/TransactionModal';

export type AppTab =
  | 'overview'
  | 'transactions'
  | 'service_motor'
  | 'service_mobil'
  | 'wallets'
  | 'stocks'
  | 'budgets'
  | 'settings';

interface AppShellProps {
  dashboard: DashboardPayload;
  theme: ThemeMode;
  onToggleTheme: (target?: ThemeMode) => void;
  onRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: any }[] = [
  { id: 'overview', label: 'Beranda', icon: LayoutDashboard },
  { id: 'transactions', label: 'Riwayat', icon: ListOrdered },
  { id: 'budgets', label: 'Forecast & Target', icon: PieChart },
  { id: 'service_motor', label: 'Servis Motor', icon: Bike },
  { id: 'service_mobil', label: 'Servis Mobil', icon: Car },
  { id: 'settings', label: 'Pengaturan Akun', icon: Settings },
  { id: 'wallets', label: 'Kartu & Saldo', icon: CreditCard },
  { id: 'stocks', label: 'Saham', icon: TrendingUp },
];

export function AppShell({
  dashboard,
  theme,
  onToggleTheme,
  onRefresh,
  onSignOut,
}: AppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<TxType>('expense');
  const [modalWalletId, setModalWalletId] = useState<number | undefined>(undefined);
  const [refreshTick, setRefreshTick] = useState(0);

  const handleOpenTxModal = (type: TxType = 'expense', walletId?: number) => {
    setModalType(type);
    setModalWalletId(walletId);
    setModalOpen(true);
  };

  const handleRefreshAll = async () => {
    await onRefresh();
    setRefreshTick((t) => t + 1);
  };

  const isNoir = theme === 'noir';

  return (
    <div className="min-h-screen kb-mesh-bg pb-24 lg:pb-8 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 pt-2.5 sm:pt-4 flex flex-col lg:flex-row gap-5">
        {/* Desktop Glass Sidebar */}
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between glass-panel-strong rounded-[28px] p-4 h-[calc(100vh-2rem)] sticky top-4">
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-2 pt-1">
              <BrandLogo size={38} theme={theme} />
              <div>
                <p className="font-display font-bold text-sm text-[#081F3D] dark:text-white leading-tight">
                  Personal Budgeting
                </p>
                <p className="text-[11px] text-[#4B6584] dark:text-zinc-400 mt-0.5">Keuangan Pribadi</p>
              </div>
            </div>

            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-[#18385E] dark:text-zinc-200 hover:bg-sky-500/10 dark:hover:bg-white/10'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        className={`absolute inset-0 rounded-2xl shadow-md ${
                          isNoir
                            ? 'bg-gradient-to-r from-zinc-700 to-zinc-800 border border-white/20'
                            : 'bg-gradient-to-r from-[#0059A8] to-[#0284C7] shadow-blue-600/25'
                        }`}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      />
                    )}
                    <Icon className="relative z-10 w-4 h-4 shrink-0" />
                    <span className="relative z-10 truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/15">
            <div className="px-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4B6584] dark:text-zinc-400">Tema</span>
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
            </div>

            <RippleButton variant="glass" size="sm" className="w-full" onClick={onSignOut}>
              <LogOut className="w-4 h-4" />
              Keluar
            </RippleButton>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'overview' && (
                <DashboardOverview
                  data={dashboard}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                  onRefresh={handleRefreshAll}
                  onOpenTxModal={handleOpenTxModal}
                  onNavigateTab={setActiveTab}
                  onSignOut={onSignOut}
                />
              )}
              {activeTab === 'transactions' && (
                <TransactionsPage
                  wallets={dashboard.wallets}
                  onOpenTxModal={handleOpenTxModal}
                  onDataChanged={handleRefreshAll}
                />
              )}
              {activeTab === 'service_motor' && (
                <GaragePage
                  vehicleMode="motor"
                  onOpenTxModal={handleOpenTxModal}
                  refreshTrigger={refreshTick}
                  onDataChanged={handleRefreshAll}
                />
              )}
              {activeTab === 'service_mobil' && (
                <GaragePage
                  vehicleMode="mobil"
                  onOpenTxModal={handleOpenTxModal}
                  refreshTrigger={refreshTick}
                  onDataChanged={handleRefreshAll}
                />
              )}
              {activeTab === 'wallets' && (
                <WalletsPage
                  wallets={dashboard.wallets}
                  theme={theme}
                  onOpenTxModal={handleOpenTxModal}
                  onDataChanged={handleRefreshAll}
                />
              )}
              {activeTab === 'stocks' && (
                <StocksPage
                  onOpenTxModal={handleOpenTxModal}
                  refreshTrigger={refreshTick}
                  onDataChanged={handleRefreshAll}
                />
              )}
              {activeTab === 'budgets' && (
                <BudgetsPage refreshTrigger={refreshTick} onDataChanged={handleRefreshAll} />
              )}
              {activeTab === 'settings' && (
                <SettingsPage
                  user={dashboard.user}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                  onDataChanged={handleRefreshAll}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Symmetrical Mobile Bottom Navigation Dock: Beranda | Riwayat | Target | + | Motor | Mobil | Akun */}
      <nav
        className={`lg:hidden fixed bottom-2.5 left-2 right-2 z-40 rounded-3xl px-1 py-2 grid grid-cols-7 items-center shadow-xl border ${
          isNoir
            ? 'bg-zinc-950/92 backdrop-blur-xl text-zinc-100 border-white/15'
            : 'bg-gradient-to-r from-[#004A98] via-[#0060AF] to-[#0077D4] dark:from-[#071635] dark:to-[#0F316E] text-white border-white/20'
        }`}
      >
        {[
          { id: 'overview' as AppTab, label: 'Beranda', icon: LayoutDashboard },
          { id: 'transactions' as AppTab, label: 'Riwayat', icon: ListOrdered },
          { id: 'budgets' as AppTab, label: 'Target', icon: PieChart },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 rounded-xl text-[9.5px] font-bold cursor-pointer min-w-0 ${
                active ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate w-full text-center">{item.label}</span>
            </button>
          );
        })}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => handleOpenTxModal('expense')}
            className={`-mt-6 w-10 h-10 rounded-2xl rotate-45 border-2 border-white shadow-lg flex items-center justify-center cursor-pointer shrink-0 ${
              isNoir ? 'bg-zinc-100 text-zinc-950' : 'bg-gradient-to-br from-sky-400 to-blue-600 text-white'
            }`}
            title="Catat Transaksi"
          >
            <span className="-rotate-45 text-lg font-bold leading-none">+</span>
          </button>
        </div>

        {[
          { id: 'service_motor' as AppTab, label: 'Motor', icon: Bike },
          { id: 'service_mobil' as AppTab, label: 'Mobil', icon: Car },
          { id: 'settings' as AppTab, label: 'Akun', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 py-1 rounded-xl text-[9.5px] font-bold cursor-pointer min-w-0 ${
                active ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate w-full text-center">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Complex Transaction Modal */}
      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        wallets={dashboard.wallets}
        vehicles={dashboard.vehicles}
        initialType={modalType}
        initialWalletId={modalWalletId}
        onSaved={handleRefreshAll}
      />
    </div>
  );
}
