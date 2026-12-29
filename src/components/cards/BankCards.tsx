import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, TrendingUp, Wifi } from 'lucide-react';
import { StockHolding, ThemeMode, WalletCard } from '../../types';
import { formatIDR, maskAccountNumber } from '../../lib/format';
import { AnimatedMoney, useClickRipple } from '../ui/GlassPrimitives';

function ProviderBadge({ provider, code, name }: { provider: string; code: string; name: string }) {
  if (provider === 'bca') {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-white/95 flex items-center justify-center shadow-sm shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M4 12C4 7.58 7.58 4 12 4C14.8 4 17.25 5.44 18.68 7.62L14.95 10.2C14.28 9.08 13.21 8.35 12 8.35C9.98 8.35 8.35 9.98 8.35 12C8.35 14.02 9.98 15.65 12 15.65C13.3 15.65 14.44 14.96 15.08 13.92L18.88 16.36C17.46 18.56 14.92 20 12 20C7.58 20 4 16.42 4 12Z" fill="#005BAA" />
            <circle cx="16.5" cy="12" r="2.6" fill="#0095DA" />
          </svg>
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold text-white leading-none block truncate">{name}</span>
          <span className="text-[10px] text-white/75 mt-0.5 block">Tahapan</span>
        </div>
      </div>
    );
  }

  if (provider === 'gopay') {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-white/95 flex items-center justify-center shadow-sm shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" fill="#00AED6" />
            <circle cx="12" cy="12" r="4.2" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="1.9" fill="#0064B7" />
          </svg>
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold text-white leading-none block truncate">{name}</span>
          <span className="text-[10px] text-white/75 mt-0.5 block">Dompet Digital</span>
        </div>
      </div>
    );
  }

  if (provider === 'ocbc') {
    return (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-white/95 flex items-center justify-center shadow-sm shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="#D91E2A" strokeWidth="2.4" />
            <path d="M5.5 14.5C8.5 10.5 13 9 19 10" stroke="#0F294A" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="15.5" cy="8.5" r="1.6" fill="#D91E2A" />
          </svg>
        </div>
        <div className="min-w-0">
          <span className="text-xs font-bold text-white leading-none block truncate">{name}</span>
          <span className="text-[10px] text-white/75 mt-0.5 block">Nyala</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center text-white font-bold text-[11px]">
        {code.slice(0, 3)}
      </div>
      <div className="min-w-0">
        <span className="text-xs font-bold text-white leading-none block truncate">{name}</span>
        <span className="text-[10px] text-white/75 mt-0.5 block">{code}</span>
      </div>
    </div>
  );
}

export function VisualBankCard({
  wallet,
  selected = false,
  theme = 'light',
  onSelect,
  onTransferClick,
  compact = false,
}: {
  wallet: WalletCard;
  selected?: boolean;
  theme?: ThemeMode;
  onSelect?: (wallet: WalletCard) => void;
  onTransferClick?: (wallet: WalletCard) => void;
  compact?: boolean;
}) {
  const [showNumber, setShowNumber] = useState(false);
  const { triggerRipple, rippleNodes } = useClickRipple();

  const cardTheme =
    theme === 'noir'
      ? wallet.provider === 'bca'
        ? 'from-zinc-800/90 via-zinc-700/80 to-zinc-900/95'
        : wallet.provider === 'gopay'
          ? 'from-zinc-700/85 via-neutral-600/75 to-zinc-900/95'
          : 'from-neutral-900/95 via-zinc-800/85 to-black/95'
      : wallet.provider === 'bca'
        ? 'from-white/30 via-sky-200/20 to-blue-950/35'
        : wallet.provider === 'gopay'
          ? 'from-cyan-200/25 via-sky-300/20 to-blue-900/35'
          : wallet.provider === 'ocbc'
            ? 'from-slate-900/75 via-blue-950/70 to-indigo-950/85'
            : 'from-white/25 via-blue-300/20 to-slate-900/45';

  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={(e) => {
        triggerRipple(e);
        onSelect?.(wallet);
      }}
      className={`kb-card-shine relative overflow-hidden rounded-[22px] ${
        compact ? 'p-4 min-h-[168px]' : 'p-5 min-h-[186px]'
      } flex flex-col justify-between text-white cursor-pointer select-none bg-gradient-to-br ${cardTheme} backdrop-blur-xl shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)] border ${
        selected ? 'border-white/75 ring-2 ring-white/40' : 'border-white/30'
      }`}
    >
      {rippleNodes}

      {/* Frosted Finora-like diagonal inner orb glow */}
      <div className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-white/18 blur-xl" />
      <div className="pointer-events-none absolute left-1/3 top-2 w-24 h-24 rounded-full bg-white/12 blur-2xl" />

      {/* Top row */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <ProviderBadge provider={wallet.provider} code={wallet.code} name={wallet.name} />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowNumber((s) => !s);
            }}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            title={showNumber ? 'Sembunyikan Nomor' : 'Tampilkan Nomor'}
          >
            {showNumber ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <Wifi className="w-3.5 h-3.5 rotate-90 text-white/75" />
        </div>
      </div>

      {/* Balance prominently placed in Finora frosted layout */}
      <div className="relative z-10 my-2">
        <p className="text-[11px] text-white/75">Saldo</p>
        <div className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight mt-0.5 text-white">
          <AnimatedMoney value={wallet.balance} />
        </div>
      </div>

      {/* Bottom row: masked card number & action */}
      <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/15 text-[11px]">
        <span className="font-num tracking-wider text-white/85">
          {maskAccountNumber(wallet.accountNumber, showNumber)}
        </span>

        {onTransferClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTransferClick(wallet);
            }}
            className="px-2.5 py-0.5 rounded-full bg-white/18 hover:bg-white/30 text-[11px] font-semibold text-white transition-colors cursor-pointer"
          >
            Transfer
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function StockPortfolioCard({
  holdings,
  totalInvested,
  totalMarketValue,
  totalProfit,
  profitPercent,
  monthlyStockTarget,
  monthlyStockSaving,
  theme = 'light',
  onOpenStocks,
  onQuickBuyStock,
  compact = false,
}: {
  holdings: StockHolding[];
  totalInvested: number;
  totalMarketValue: number;
  totalProfit: number;
  profitPercent: number;
  monthlyStockTarget: number;
  monthlyStockSaving: number;
  theme?: ThemeMode;
  onOpenStocks: () => void;
  onQuickBuyStock: () => void;
  compact?: boolean;
}) {
  const { triggerRipple, rippleNodes } = useClickRipple();
  const isGain = totalProfit >= 0;
  const targetPct = monthlyStockTarget > 0 ? Math.min(100, Math.round((monthlyStockSaving / monthlyStockTarget) * 100)) : 0;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={(e) => {
        triggerRipple(e);
        onOpenStocks();
      }}
      className={`kb-card-shine relative overflow-hidden rounded-[22px] ${
        compact ? 'p-4 min-h-[168px]' : 'p-5 min-h-[186px]'
      } flex flex-col justify-between cursor-pointer select-none text-white backdrop-blur-xl shadow-[0_18px_36px_-14px_rgba(0,0,0,0.45)] border border-white/30 ${
        theme === 'noir'
          ? 'bg-gradient-to-br from-zinc-900/95 via-neutral-800/85 to-black/95'
          : 'bg-gradient-to-br from-slate-900/65 via-blue-950/65 to-sky-900/75'
      }`}
    >
      {rippleNodes}
      <div className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-white/15 blur-xl" />

      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-bold leading-none">Kartu Saham Saya</p>
            <p className="text-[10px] text-white/75 mt-0.5">{holdings.length} Emiten Pilihan</p>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-num border ${
            isGain
              ? 'bg-emerald-400/20 text-emerald-200 border-emerald-400/30'
              : 'bg-rose-400/20 text-rose-200 border-rose-400/30'
          }`}
        >
          {isGain ? '+' : ''}
          {profitPercent.toFixed(2)}%
        </span>
      </div>

      <div className="relative z-10 my-2">
        <p className="text-[11px] text-white/75">Nilai Portofolio</p>
        <div className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight mt-0.5">
          <AnimatedMoney value={totalMarketValue} />
        </div>
      </div>

      <div className="relative z-10 pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-white/80 font-num">
          Modal {formatIDR(totalInvested, true)} · {targetPct}%
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickBuyStock();
          }}
          className="px-2.5 py-0.5 rounded-full bg-white/18 hover:bg-white/30 text-[11px] font-semibold text-white transition-colors cursor-pointer"
        >
          + Nabung
        </button>
      </div>
    </motion.div>
  );
}
