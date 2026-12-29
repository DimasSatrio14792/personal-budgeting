import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, Trash2, ShieldAlert } from 'lucide-react';
import { GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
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

export function BudgetsPage({ refreshTrigger, onDataChanged }: BudgetsPageProps) {
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);

  const [bCat, setBCat] = useState(BUDGET_CATS[0]);
  const [bLimit, setBLimit] = useState('2500000');

  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('15000000');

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
      body: JSON.stringify({ title: gTitle, targetAmount: Number(gTarget) }),
    });
    setGTitle('');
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white">
          Anggaran Bulanan & Target Tabungan
        </h1>
        <p className="text-xs sm:text-sm text-[#4B6584] dark:text-sky-200/75">
          Atur limit pengeluaran per kategori dan pantau progres target finansial Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Budgets */}
        <GlassPanel className="lg:col-span-6 p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#0060AF] dark:text-sky-300" />
            Anggaran per Kategori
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
                className="p-3.5 rounded-2xl bg-white/60 dark:bg-[#081530]/65 border border-sky-500/15 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-sm">{b.category}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-num font-bold">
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
                <div className="h-2.5 rounded-full bg-sky-500/12 overflow-hidden">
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

        {/* Savings Goals */}
        <GlassPanel className="lg:col-span-6 p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-[#0060AF] dark:text-sky-300" />
            Target Dana & Impian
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
              <Plus className="w-4 h-4" /> Tambah Target
            </RippleButton>
          </form>

          <div className="space-y-3 pt-2">
            {goals.map((g) => {
              const pct = g.target_amount > 0 ? Math.min(100, Math.round((g.current_amount / g.target_amount) * 100)) : 0;
              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-white/60 dark:bg-[#081530]/65 border border-sky-500/15 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{g.title}</p>
                      <p className="text-[11px] font-num text-[#4B6584] dark:text-sky-200/75">
                        {formatIDR(g.current_amount)} / {formatIDR(g.target_amount)} ({pct}%)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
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
                  <div className="h-2.5 rounded-full bg-sky-500/12 overflow-hidden">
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
      </div>
    </div>
  );
}
