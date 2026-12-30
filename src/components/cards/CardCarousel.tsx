import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StockHolding, ThemeMode, WalletCard } from '../../types';
import { StockPortfolioCard, VisualBankCard } from './BankCards';

interface CardCarouselProps {
  wallets: WalletCard[];
  stockHoldings: StockHolding[];
  stockSummary: {
    totalInvested: number;
    totalMarketValue: number;
    totalProfit: number;
    profitPercent: number;
  };
  monthlyStockTarget: number;
  monthlyStockSaving: number;
  theme: ThemeMode;
  activeWalletFilterId: number | null;
  onSelectWalletFilter: (walletId: number | null) => void;
  onTransferWallet: (wallet: WalletCard) => void;
  onOpenStocks: () => void;
  onQuickBuyStock: () => void;
}

export function CardCarousel({
  wallets,
  stockHoldings,
  stockSummary,
  monthlyStockTarget,
  monthlyStockSaving,
  theme,
  activeWalletFilterId,
  onSelectWalletFilter,
  onTransferWallet,
  onOpenStocks,
  onQuickBuyStock,
}: CardCarouselProps) {
  const totalSlides = wallets.length + 1;
  const [activeIndex, setActiveIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
    setActiveIndex(clamped);
  };

  const slides: Array<{ key: string; kind: 'wallet'; wallet: WalletCard } | { key: string; kind: 'stock' }> = [
    ...wallets.map((w) => ({ key: `w-${w.id}`, kind: 'wallet' as const, wallet: w })),
    { key: 'stock-card', kind: 'stock' as const },
  ];

  return (
    <div className="w-full space-y-3.5">
      {/* Centered Peeking Horizontal Card Deck (fixed-height absolute stage for zero layout jump) */}
      <div
        className="relative flex items-center justify-center py-1 overflow-hidden touch-pan-y select-none"
        onPointerDown={(e) => {
          pointerStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (pointerStartX.current === null) return;
          const delta = e.clientX - pointerStartX.current;
          pointerStartX.current = null;
          if (delta < -40) goToIndex(activeIndex + 1);
          else if (delta > 40) goToIndex(activeIndex - 1);
        }}
        onPointerCancel={() => {
          pointerStartX.current = null;
        }}
      >
        <button
          type="button"
          onClick={() => goToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Kartu Sebelumnya"
          className="hidden sm:flex absolute left-1 sm:left-3 z-30 w-9 h-9 rounded-full bg-white/18 hover:bg-white/30 backdrop-blur-md text-white items-center justify-center disabled:opacity-25 hover:scale-105 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => goToIndex(activeIndex + 1)}
          disabled={activeIndex >= slides.length - 1}
          aria-label="Kartu Berikutnya"
          className="hidden sm:flex absolute right-1 sm:right-3 z-30 w-9 h-9 rounded-full bg-white/18 hover:bg-white/30 backdrop-blur-md text-white items-center justify-center disabled:opacity-25 hover:scale-105 transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="relative w-full max-w-[860px] mx-auto flex items-center justify-center h-[196px] sm:h-[208px]">
          {slides.map((slide, idx) => {
            const offset = idx - activeIndex;
            const isCenter = offset === 0;
            const absOffset = Math.abs(offset);

            const xTranslate = `${offset * 90}%`;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.88 : 0.78;
            const zIndex = isCenter ? 20 : absOffset === 1 ? 10 : 1;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.92 : 0;

            return (
              <motion.div
                key={slide.key}
                initial={false}
                animate={{
                  x: xTranslate,
                  scale,
                  opacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 28,
                  mass: 0.9,
                }}
                style={{
                  zIndex,
                  pointerEvents: absOffset <= 1 ? 'auto' : 'none',
                  willChange: 'transform, opacity',
                }}
                className="absolute w-full max-w-[292px] sm:max-w-[385px] cursor-pointer"
                onClick={() => {
                  if (!isCenter) {
                    goToIndex(idx);
                  }
                }}
              >
                {slide.kind === 'wallet' ? (
                  <VisualBankCard
                    wallet={slide.wallet}
                    theme={theme}
                    selected={isCenter && activeWalletFilterId === slide.wallet.id}
                    onSelect={(w) => {
                      if (!isCenter) {
                        goToIndex(idx);
                      } else {
                        onSelectWalletFilter(activeWalletFilterId === w.id ? null : w.id);
                      }
                    }}
                    onTransferClick={isCenter ? onTransferWallet : undefined}
                  />
                ) : (
                  <StockPortfolioCard
                    holdings={stockHoldings}
                    theme={theme}
                    totalInvested={stockSummary.totalInvested}
                    totalMarketValue={stockSummary.totalMarketValue}
                    totalProfit={stockSummary.totalProfit}
                    profitPercent={stockSummary.profitPercent}
                    monthlyStockTarget={monthlyStockTarget}
                    monthlyStockSaving={monthlyStockSaving}
                    onOpenStocks={() => {
                      if (!isCenter) goToIndex(idx);
                      else onOpenStocks();
                    }}
                    onQuickBuyStock={onQuickBuyStock}
                  />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Pagination Indicator Dots & Card Pills */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.key}
                type="button"
                onClick={() => goToIndex(idx)}
                aria-label={`Pilih kartu ${slide.kind === 'wallet' ? slide.wallet.name : 'Saham'}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  active ? 'w-7 bg-white' : 'w-2 bg-white/40 hover:bg-white/65'
                }`}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {slides.map((slide, idx) => {
            const label =
              slide.kind === 'wallet'
                ? slide.wallet.provider === 'gopay'
                  ? 'GoPay'
                  : slide.wallet.code
                : 'Saham';
            const active = idx === activeIndex;
            return (
              <button
                key={`pill-${slide.key}`}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'bg-white/15 text-white/85 hover:bg-white/25'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
