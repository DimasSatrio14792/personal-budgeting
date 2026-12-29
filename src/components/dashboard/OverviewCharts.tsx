import React from 'react';
import { motion } from 'framer-motion';
import { GlassPanel } from '../ui/GlassPrimitives';
import { formatIDR } from '../../lib/format';

export function OverviewCharts({
  dailySeries,
  categoryBreakdown,
}: {
  dailySeries: { date: string; label: string; inflow: number; outflow: number; stockBuy: number }[];
  categoryBreakdown: { category: string; total: number }[];
}) {
  const maxVal = Math.max(
    1,
    ...dailySeries.flatMap((d) => [d.inflow, d.outflow + d.stockBuy])
  );
  const totalCat = Math.max(
    1,
    categoryBreakdown.reduce((s, c) => s + c.total, 0)
  );

  const barColors = [
    'from-[#0052A3] to-[#0284C7]',
    'from-[#0284C7] to-[#38BDF8]',
    'from-[#1D4ED8] to-[#60A5FA]',
    'from-[#0369A1] to-[#22D3EE]',
    'from-[#0F766E] to-[#34D399]',
    'from-[#3B82F6] to-[#93C5FD]',
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 7-Day Cashflow Bar Chart */}
      <GlassPanel className="lg:col-span-7 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display font-bold text-base text-[#081F3D] dark:text-white">
              Arus Kas 7 Hari Terakhir
            </h3>
            <p className="text-xs text-[#4B6584] dark:text-sky-200/75">
              Perbandingan Pemasukan vs Pengeluaran & Nabung Saham
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Masuk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0073E6]" />
              Keluar / Saham
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 h-44 items-end pt-2">
          {dailySeries.map((day) => {
            const inH = Math.max(4, Math.round((day.inflow / maxVal) * 100));
            const outTotal = day.outflow + day.stockBuy;
            const outH = Math.max(4, Math.round((outTotal / maxVal) * 100));

            return (
              <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2 group">
                <div className="w-full flex-1 flex items-end justify-center gap-1 sm:gap-1.5">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${inH}%` }}
                    transition={{ duration: 0.55 }}
                    title={`Masuk ${day.date}: ${formatIDR(day.inflow)}`}
                    className="w-3 sm:w-4 rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 opacity-90 group-hover:opacity-100"
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${outH}%` }}
                    transition={{ duration: 0.55 }}
                    title={`Keluar/Saham ${day.date}: ${formatIDR(outTotal)}`}
                    className="w-3 sm:w-4 rounded-t-lg bg-gradient-to-t from-[#0052A3] to-[#38BDF8] opacity-90 group-hover:opacity-100"
                  />
                </div>
                <span className="text-[10px] font-num text-[#4B6584] dark:text-sky-200/75">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </GlassPanel>

      {/* Category Distribution */}
      <GlassPanel className="lg:col-span-5 p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="font-display font-bold text-base text-[#081F3D] dark:text-white">
            Komposisi Alokasi Bulan Ini
          </h3>
          <p className="text-xs text-[#4B6584] dark:text-sky-200/75">
            Distribusi pengeluaran, servis kendaraan, & saham
          </p>
        </div>

        <div className="space-y-3">
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#4B6584] dark:text-sky-200/70 py-8 text-center">
              Belum ada alokasi pengeluaran bulan ini.
            </p>
          ) : (
            categoryBreakdown.map((item, idx) => {
              const pct = Math.round((item.total / totalCat) * 100);
              return (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0B223E] dark:text-sky-100 truncate pr-2">
                      {item.category}
                    </span>
                    <span className="font-num font-bold text-[#005BAE] dark:text-sky-300 shrink-0">
                      {formatIDR(item.total, true)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-sky-500/12 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.06 }}
                      className={`h-full rounded-full bg-gradient-to-r ${barColors[idx % barColors.length]}`}
                    />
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
