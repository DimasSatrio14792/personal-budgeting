import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, Flame, Plus, ShieldAlert, Target, Trash2, TrendingUp } from 'lucide-react';
import { AnimatedMoney, GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { BudgetItem, SavingsGoal } from '../types';
import { apiFetch } from '../lib/api';
import { formatIDR } from '../lib/format';

interface BudgetsPageProps {
  refreshTrigger: number;
  onDataChanged: () => Promise<void>;
}

const BUDGET_CATS = [
  'Makanan & Minuman',
  'Transportasi & BBM',
  'Servis Kendaraan',
  'Belanja & Kebutuhan',
  'Tagihan & Langganan',
  'Hiburan & Gaya Hidup',
  'Kesehatan',
  'Nabung Saham',
];

function addMonthsLabel(monthsToAdd: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsToAdd, 1);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${months[target.getMonth()]} ${target.getFullYear()}`;
}

export function BudgetsPage({ refreshTrigger, onDataChanged }: BudgetsPageProps) {
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);

  // Forecast Nabung interactive state
  const [monthlySave, setMonthlySave] = useState(3000000);
  const [annualReturn, setAnnualReturn] = useState(8);
  const [forecastGoalTarget, setForecastGoalTarget] = useState(50000000);

  const [bCat, setBCat] = useState(BUDGET_CATS[0]);
  const [bLimit, setBLimit] = useState('2500000');

  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('15000000');
  const [gDate, setGDate] = useState('');

  const loadData = async () => {
    const res = await apiFetch('/api/budgets');
    setBudgets(res.budgets || []);
    setGoals(res.goals || []);
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/budgets', {
      method: 'POST',
      body: JSON.stringify({ category: bCat, monthlyLimit: Number(bLimit) }),
    });
    await Promise.all([loadData(), onDataChanged()]);
  };

  const handleDeleteBudget = async (id: number) => {
    await apiFetch(`/api/budgets/${id}`, { method: 'DELETE' });
    await Promise.all([loadData(), onDataChanged()]);
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim()) return;
    await apiFetch('/api/budgets/goals', {
      method: 'POST',
      body: JSON.stringify({ title: gTitle, targetAmount: Number(gTarget), targetDate: gDate }),
    });
    setGTitle('');
    setGDate('');
    await Promise.all([loadData(), onDataChanged()]);
  };

  const handleContributeGoal = async (id: number, amount: number) => {
    await apiFetch(`/api/budgets/goals/${id}/contribute`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
    await Promise.all([loadData(), onDataChanged()]);
  };

  const handleDeleteGoal = async (id: number) => {
    await apiFetch(`/api/budgets/goals/${id}`, { method: 'DELETE' });
    await Promise.all([loadData(), onDataChanged()]);
  };

  const totalGoalsSaved = goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
  const totalGoalsTarget = goals.reduce((s, g) => s + Number(g.target_amount || 0), 0);
  const overallGoalPct = totalGoalsTarget > 0 ? Math.min(100, Math.round((totalGoalsSaved / totalGoalsTarget) * 100)) : 0;

  const projectMonths = (months: number) => {
    const r = annualReturn / 100 / 12;
    if (r === 0) return monthlySave * months;
    return Math.round(monthlySave * ((Math.pow(1 + r, months) - 1) / r));
  };

  const monthsToGoal = (() => {
    if (monthlySave <= 0) return 0;
    const remaining = Math.max(0, forecastGoalTarget - totalGoalsSaved);
    if (remaining === 0) return 0;
    const r = annualReturn / 100 / 12;
    if (r === 0) return Math.ceil(remaining / monthlySave);
    let bal = totalGoalsSaved;
    let m = 0;
    while (bal < forecastGoalTarget && m < 360) {
      bal = bal * (1 + r) + monthlySave;
      m++;
    }
    return m;
  })();

  const forecastBars = [
    { label: '6 Bulan', val: projectMonths(6), h: '28%' },
    { label: '1 Tahun', val: projectMonths(12), h: '48%' },
    { label: '3 Tahun', val: projectMonths(36), h: '76%' },
    { label: '5 Tahun', val: projectMonths(60), h: '100%' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#081F3D] dark:text-white">
          Forecast Nabung &amp; Target Keuangan
        </h1>
        <p className="text-xs sm:text-sm text-[#4B6584] dark:text-zinc-300 mt-0.5">
          Simulasikan rencana menabung Anda, pantau kapan target tercapai, dan jaga semangat kumpulkan dana.
        </p>
      </div>

      {/* Motivational Overall Progress + Forecast Simulator */}
      <GlassPanel strong className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sky-500/15 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white flex items-center justify-center shadow-md shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#4B6584] dark:text-zinc-400">
                Total Tabungan Goal Terkumpul ({overallGoalPct}%)
              </p>
              <div className="text-xl sm:text-2xl font-extrabold text-[#081F3D] dark:text-white">
                <AnimatedMoney value={totalGoalsSaved} />{' '}
                <span className="text-xs font-semibold text-[#4B6584] dark:text-zinc-400 font-num whitespace-nowrap">
                  dari {formatIDR(totalGoalsTarget)}
                </span>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-2">
            <CalendarClock className="w-4 h-4 shrink-0" />
            {monthsToGoal === 0 ? (
              <span>Target simulasi sudah tercapai!</span>
            ) : (
              <span>
                Target {formatIDR(forecastGoalTarget, true)} tercapai dalam{' '}
                <strong className="font-num">{monthsToGoal} bulan</strong> ({addMonthsLabel(monthsToGoal)})
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display font-bold text-base flex items-center gap-2 text-[#081F3D] dark:text-white">
              <TrendingUp className="w-4.5 h-4.5 text-[#0060AF] dark:text-white" />
              Simulasi Forecast Nabung
            </h2>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Nabung Rutin per Bulan</span>
                <span className="font-num text-[#0060AF] dark:text-white">{formatIDR(monthlySave)}</span>
              </div>
              <input
                type="range"
                min={250000}
                max={20000000}
                step={250000}
                value={monthlySave}
                onChange={(e) => setMonthlySave(Number(e.target.value))}
                className="w-full accent-[#0060AF] dark:accent-white cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Target Impian yang Ingin Dicapai</span>
                <span className="font-num text-[#0060AF] dark:text-white">{formatIDR(forecastGoalTarget, true)}</span>
              </div>
              <input
                type="range"
                min={5000000}
                max={250000000}
                step={5000000}
                value={forecastGoalTarget}
                onChange={(e) => setForecastGoalTarget(Number(e.target.value))}
                className="w-full accent-[#0060AF] dark:accent-white cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Imbal Hasil (Tabungan 0% · Saham ~12%)</span>
                <span className="font-num text-[#0060AF] dark:text-white">{annualReturn}% / tahun</span>
              </div>
              <input
                type="range"
                min={0}
                max={18}
                step={1}
                value={annualReturn}
                onChange={(e) => setAnnualReturn(Number(e.target.value))}
                className="w-full accent-[#0060AF] dark:accent-white cursor-pointer"
              />
            </div>
          </div>

          {/* 4 Forecast Milestone Bars */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {forecastBars.map((bar) => (
              <div
                key={bar.label}
                className="rounded-2xl p-3.5 bg-sky-50/75 dark:bg-white/6 border border-sky-500/15 dark:border-white/10 flex flex-col justify-between min-h-[124px]"
              >
                <div>
                  <p className="text-[11px] font-semibold text-[#4B6584] dark:text-zinc-400">{bar.label}</p>
                  <p className="text-sm sm:text-base font-extrabold font-num text-[#005BAE] dark:text-white mt-0.5">
                    {formatIDR(bar.val, true)}
                  </p>
                </div>
                <div className="mt-3 h-16 flex items-end">
                  <motion.div
                    animate={{ height: bar.h }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    className="w-full rounded-xl bg-gradient-to-t from-[#0052A3] via-[#0077E6] to-[#38BDF8] dark:from-zinc-600 dark:via-zinc-300 dark:to-white shadow-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassPanel>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Savings Goals */}
        <GlassPanel className="lg:col-span-6 p-4 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-[#0060AF] dark:text-white" />
            Target &amp; Goal Nabung Anda
          </h2>

          <form onSubmit={handleAddGoal} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              placeholder="Nama Target (Dana Darurat)"
              className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
            />
            <input
              type="number"
              min={10000}
              value={gTarget}
              onChange={(e) => setGTarget(e.target.value)}
              placeholder="Nominal Target"
              className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm font-num"
            />
            <RippleButton type="submit" variant="primary" size="sm">
              <Plus className="w-4 h-4" /> Buat Goal
            </RippleButton>
          </form>

          <div className="space-y-3 pt-2">
            {goals.map((g) => {
              const pct = g.target_amount > 0 ? Math.min(100, Math.round((g.current_amount / g.target_amount) * 100)) : 0;
              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-sky-500/15 dark:border-white/10 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{g.title}</p>
                      <p className="text-[11px] font-num text-[#4B6584] dark:text-zinc-400">
                        {formatIDR(g.current_amount)} / {formatIDR(g.target_amount)} ({pct}%)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RippleButton
                        variant="glass"
                        size="sm"
                        onClick={() => handleContributeGoal(g.id, 250000)}
                      >
                        +250 Rb
                      </RippleButton>
                      <RippleButton
                        variant="glass"
                        size="sm"
                        onClick={() => handleContributeGoal(g.id, 500000)}
                      >
                        +500 Rb
                      </RippleButton>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(g.id)}
                        className="text-rose-500 hover:bg-rose-500/15 p-1.5 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-sky-500/12 dark:bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </GlassPanel>

        {/* Monthly Budgets */}
        <GlassPanel className="lg:col-span-6 p-4 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#0060AF] dark:text-white" />
            Batas Anggaran Bulanan
          </h2>

          <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={bCat}
              onChange={(e) => setBCat(e.target.value)}
              className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm"
            >
              {BUDGET_CATS.map((c) => (
                <option key={c} value={c} className="text-slate-900">{c}</option>
              ))}
            </select>
            <input
              type="number"
              min={10000}
              value={bLimit}
              onChange={(e) => setBLimit(e.target.value)}
              placeholder="Batas Rp"
              className="px-3 py-2 rounded-xl glass-panel text-xs sm:text-sm font-num"
            />
            <RippleButton type="submit" variant="primary" size="sm">
              <Plus className="w-4 h-4" /> Set Batas
            </RippleButton>
          </form>

          <div className="space-y-3 pt-2">
            {budgets.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-2xl bg-white/60 dark:bg-white/5 border border-sky-500/15 dark:border-white/10 space-y-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-sm">{b.category}</span>
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <span className="font-num font-bold whitespace-nowrap">
                      {formatIDR(b.spent)} / {formatIDR(b.monthlyLimit)} ({b.percent}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteBudget(b.id)}
                      className="text-rose-500 hover:bg-rose-500/15 p-1 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-sky-500/12 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, b.percent)}%` }}
                    className={`h-full rounded-full ${
                      b.percent >= 100
                        ? 'bg-rose-500'
                        : b.percent >= b.alertThreshold
                          ? 'bg-amber-500'
                          : 'bg-gradient-to-r from-[#005BAE] to-[#38BDF8]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
