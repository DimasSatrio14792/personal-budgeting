import React, { useState } from 'react';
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

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
    setActiveIndex(clamped);
  };

  const handleDragEnd = (_: any, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (info.offset.x < -55 || info.velocity.x < -300) {
      goToIndex(activeIndex + 1);
    } else if (info.offset.x > 55 || info.velocity.x > 300) {
      goToIndex(activeIndex - 1);
    }
  };

  const slides: Array<{ key: string; kind: 'wallet'; wallet: WalletCard } | { key: string; kind: 'stock' }> = [
    ...wallets.map((w) => ({ key: `w-${w.id}`, kind: 'wallet' as const, wallet: w })),
    { key: 'stock-card', kind: 'stock' as const },
  ];

  return (
    <div className="w-full space-y-3.5">
      {/* Centered Peeking Horizontal Card Deck */}
      <div className="relative flex items-center justify-center py-1 overflow-hidden">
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

        <div className="relative w-full max-w-[860px] mx-auto flex items-center justify-center min-h-[186px] sm:min-h-[202px] px-2 sm:px-14">
          {slides.map((slide, idx) => {
            const offset = idx - activeIndex;
            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;

            if (Math.abs(offset) > 2) return null;

            const xTranslate =
              offset === 0
                ? '0%'
                : offset === -1
                  ? '-28%'
                  : offset === 1
                    ? '28%'
                    : offset < 0
                      ? '-48%'
                      : '48%';

            const scale = isCenter ? 1 : isLeft || isRight ? 0.89 : 0.8;
            const zIndex = isCenter ? 20 : isLeft || isRight ? 10 : 5;
            const opacity = isCenter ? 1 : isLeft || isRight ? 0.88 : 0;

            return (
              <motion.div
                key={slide.key}
                drag={isCenter ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.28}
                onDragEnd={isCenter ? handleDragEnd : undefined}
                animate={{
                  x: xTranslate,
                  scale,
                  opacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 340,
                  damping: 30,
                }}
                style={{ zIndex }}
                className={`${
                  isCenter ? 'relative cursor-grab active:cursor-grabbing' : 'absolute cursor-pointer'
                } w-full max-w-[275px] sm:max-w-[395px]`}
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
