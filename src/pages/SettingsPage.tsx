import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Palette, TrendingUp, User } from 'lucide-react';
import { GlassPanel, RippleButton } from '../components/ui/GlassPrimitives';
import { ThemeMode, UserProfile } from '../types';
import { apiFetch } from '../lib/api';

interface SettingsPageProps {
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: (target?: ThemeMode) => void;
  onDataChanged: () => Promise<void>;
}

const THEME_OPTIONS: { id: ThemeMode; label: string; desc: string; swatch: string }[] = [
  {
    id: 'light',
    label: 'Putih Biru',
    desc: 'Cerah, jernih & segar',
    swatch: 'from-white via-sky-200 to-blue-600',
  },
  {
    id: 'dark',
    label: 'Hitam Biru',
    desc: 'Malam & kobalt modern',
    swatch: 'from-slate-950 via-blue-900 to-sky-400',
  },
  {
    id: 'noir',
    label: 'Hitam · Abu · Putih',
    desc: 'Monokrom elegan & tenang',
    swatch: 'from-black via-zinc-500 to-white',
  },
];

export function SettingsPage({ user, theme, onToggleTheme, onDataChanged }: SettingsPageProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [monthlyStockTarget, setMonthlyStockTarget] = useState(String(user.monthlyStockTarget || 3000000));
  const [insights, setInsights] = useState<{ level: string; title: string; detail: string }[]>([]);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setFullName(user.fullName);
    setMonthlyStockTarget(String(user.monthlyStockTarget || 3000000));
  }, [user]);

  useEffect(() => {
    apiFetch('/api/ai/insights')
      .then((res) => setInsights(res.insights || []))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    await apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        fullName,
        monthlyStockTarget: Number(monthlyStockTarget),
        preferredTheme: theme,
      }),
    });
    await onDataChanged();
    setSavedMsg('Perubahan profil dan tampilan telah disimpan.');
  };

  const handleLoadDemo = async () => {
    await apiFetch('/api/auth/load-demo', { method: 'POST' });
    await onDataChanged();
    setSavedMsg('Data contoh telah ditambahkan ke akun Anda.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white">
          Akun &amp; Tampilan
        </h1>
        <p className="text-xs sm:text-sm text-[#4B6584] dark:text-zinc-400">
          Pilih tema Putih Biru, Hitam Biru, atau Hitam · Abu · Putih Elegan serta kelola profil Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassPanel strong className="lg:col-span-7 p-6 space-y-5">
          <div className="space-y-3">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#0060AF] dark:text-zinc-200" />
              Pilihan Tema Tampilan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onToggleTheme(opt.id)}
                    className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer glass-panel ${
                      active ? 'ring-2 ring-sky-500 dark:ring-white/80' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className={`w-full h-8 rounded-xl bg-gradient-to-r ${opt.swatch} mb-2.5 border border-white/20`} />
                    <p className="text-xs font-bold text-[#081F3D] dark:text-white">{opt.label}</p>
                    <p className="text-[11px] text-[#4B6584] dark:text-zinc-400 mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-white/15">
            <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-3">
              <User className="w-5 h-5 text-[#0060AF] dark:text-zinc-200" />
              Profil Akun
            </h2>

            {savedMsg && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {savedMsg}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl glass-panel text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Target Nabung Saham per Bulan (IDR)</label>
                <input
                  type="number"
                  value={monthlyStockTarget}
                  onChange={(e) => setMonthlyStockTarget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl glass-panel text-sm font-num outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <RippleButton type="submit" variant="primary">
                  Simpan Perubahan
                </RippleButton>
                <RippleButton type="button" variant="glass" onClick={handleLoadDemo}>
                  <Database className="w-4 h-4" />
                  Isi Data Contoh
                </RippleButton>
              </div>
            </form>
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-5 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#0060AF] dark:text-zinc-200" />
            Catatan Keuangan Bulan Ini
          </h2>

          <div className="space-y-3">
            {insights.length === 0 ? (
              <p className="text-xs text-[#4B6584] dark:text-zinc-400">
                Belum ada ringkasan transaksi untuk bulan ini.
              </p>
            ) : (
              insights.map((ins, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-white/60 dark:bg-white/5 border border-white/15 space-y-1"
                >
                  <p className="text-xs font-extrabold text-[#005BAE] dark:text-white">{ins.title}</p>
                  <p className="text-xs text-[#4B6584] dark:text-zinc-300 leading-relaxed">{ins.detail}</p>
                </div>
              ))
            )}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
