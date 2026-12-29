import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User, Wallet } from 'lucide-react';
import { GlassPanel, RippleButton, ThemeToggleButton } from '../components/ui/GlassPrimitives';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ThemeMode } from '../types';
import { apiFetch, setStoredToken } from '../lib/api';

interface AuthPageProps {
  initialMode: 'signin' | 'signup';
  theme: ThemeMode;
  onToggleTheme: (target?: ThemeMode) => void;
  onBackLanding: () => void;
  onAuthSuccess: (user: any) => void;
  onDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

export function AuthPage({
  initialMode,
  theme,
  onToggleTheme,
  onBackLanding,
  onAuthSuccess,
  onDemoLogin,
  demoLoading,
}: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [seedDemo, setSeedDemo] = useState(true);
  const [bcaInit, setBcaInit] = useState('15000000');
  const [gopayInit, setGopayInit] = useState('1500000');
  const [ocbcInit, setOcbcInit] = useState('10000000');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await apiFetch('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            fullName,
            email,
            password,
            preferredTheme: theme,
            seedDemo,
            initialBalances: {
              bca: Number(bcaInit || 0),
              gopay: Number(gopayInit || 0),
              ocbc: Number(ocbcInit || 0),
            },
          }),
        });
        setStoredToken(res.token);
        onAuthSuccess(res.user);
      } else {
        const res = await apiFetch('/api/auth/signin', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setStoredToken(res.token);
        onAuthSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memproses autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const previewName = fullName.trim() || 'Nama Anda';

  return (
    <div className="min-h-screen kb-mesh-bg flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      <div className="pointer-events-none fixed -top-24 right-0 w-96 h-96 rounded-full bg-sky-400/20 dark:bg-blue-600/25 blur-3xl" />

      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4 relative z-10">
        <RippleButton variant="glass" size="sm" onClick={onBackLanding}>
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Landing Page
        </RippleButton>
        <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
      </div>

      {/* Split Auth Card */}
      <div className="max-w-6xl w-full mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
        {/* Left Live Dashboard Greeting Preview */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-6 hidden lg:block space-y-5"
        >
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel text-xs font-semibold text-[#0060AF] dark:text-zinc-100">
            <BrandLogo size={22} theme={theme} />
            <span>Personal Budgeting</span>
          </div>

          <h1 className="font-display text-4xl font-bold leading-tight text-[#071B34] dark:text-white">
            {mode === 'signup'
              ? 'Satu Akun untuk Mengelola Kartu, Saham & Pengeluaran Anda.'
              : 'Selamat Datang Kembali di Personal Budgeting.'}
          </h1>

          <GlassPanel strong className="p-6 space-y-4">
            <div>
              <p className="text-xs text-[#4B6584] dark:text-sky-200/70 font-semibold">
                Tampilan Beranda Anda
              </p>
              <p className="font-display text-2xl font-extrabold text-[#081F3D] dark:text-white mt-1">
                Good Morning, {mode === 'signup' ? previewName : 'Raka Pratama'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl p-3.5 text-white bg-gradient-to-br from-[#00458B] to-[#0085D8] shadow-md">
                <p className="text-[10px] font-bold uppercase opacity-80">Kartu BCA</p>
                <p className="text-xs font-bold mt-1.5">Terhubung</p>
              </div>
              <div className="rounded-2xl p-3.5 text-white bg-gradient-to-br from-[#0073A8] to-[#00B4D8] shadow-md">
                <p className="text-[10px] font-bold uppercase opacity-80">GoPay</p>
                <p className="text-xs font-bold mt-1.5">Terhubung</p>
              </div>
              <div className="rounded-2xl p-3.5 text-white bg-gradient-to-br from-[#0B1C3E] to-[#1E40AF] shadow-md border border-rose-400/20">
                <p className="text-[10px] font-bold uppercase opacity-80">OCBC</p>
                <p className="text-xs font-bold mt-1.5">Terhubung</p>
              </div>
            </div>

            <p className="text-xs text-[#4B6584] dark:text-sky-200/75 leading-relaxed">
              Semua data transaksi pemasukan, pengeluaran, service motor, service mobil, hingga tabungan saham tersimpan aman dengan detail jam dan tanggal.
            </p>
          </GlassPanel>
        </motion.div>

        {/* Right Form Panel */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6"
        >
          <GlassPanel strong className="p-6 sm:p-8">
            {/* Switch Mode Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-sky-500/10 dark:bg-sky-950/60 border border-sky-500/15 mb-6">
              {(['signin', 'signup'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setError('');
                  }}
                  className={`relative py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    mode === tab ? 'text-white' : 'text-[#315075] dark:text-sky-200'
                  }`}
                >
                  {mode === tab && (
                    <motion.span
                      layoutId="authModePill"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#005BAE] to-[#0284C7] shadow-md"
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    />
                  )}
                  <span className="relative z-10">{tab === 'signin' ? 'Sign In (Masuk)' : 'Sign Up (Daftar)'}</span>
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-[#143358] dark:text-sky-100 mb-1.5">
                    Nama Lengkap (Tampil di sapaan Good Morning)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B6584] dark:text-sky-300/70" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl glass-panel text-sm outline-none focus:ring-2 focus:ring-sky-500/50"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#143358] dark:text-sky-100 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B6584] dark:text-sky-300/70" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl glass-panel text-sm outline-none focus:ring-2 focus:ring-sky-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#143358] dark:text-sky-100 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4B6584] dark:text-sky-300/70" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-10 pr-10 py-2.5 rounded-2xl glass-panel text-sm outline-none focus:ring-2 focus:ring-sky-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4B6584] dark:text-sky-300/70 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div className="p-4 rounded-2xl bg-sky-500/8 border border-sky-500/20 space-y-3">
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={seedDemo}
                      onChange={(e) => setSeedDemo(e.target.checked)}
                      className="mt-0.5 accent-[#0060AF]"
                    />
                    <span>
                      <strong className="text-[#08203E] dark:text-white block">
                        Isi contoh transaksi awal (BCA, GoPay, OCBC, Saham, Motor & Mobil)
                      </strong>
                      <span className="text-[#4B6584] dark:text-sky-200/75">
                        Matikan centang jika ingin mengisi saldo awal BCA, GoPay & OCBC dari nol secara manual.
                      </span>
                    </span>
                  </label>

                  {!seedDemo && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <label className="text-[11px] font-bold block mb-1">Saldo Awal BCA</label>
                        <input
                          type="number"
                          value={bcaInit}
                          onChange={(e) => setBcaInit(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl glass-panel text-xs font-num"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold block mb-1">Saldo GoPay</label>
                        <input
                          type="number"
                          value={gopayInit}
                          onChange={(e) => setGopayInit(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl glass-panel text-xs font-num"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold block mb-1">Saldo OCBC</label>
                        <input
                          type="number"
                          value={ocbcInit}
                          onChange={(e) => setOcbcInit(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl glass-panel text-xs font-num"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <RippleButton type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading
                  ? 'Memproses...'
                  : mode === 'signup'
                    ? 'Buat Akun & Masuk Dashboard'
                    : 'Sign In ke Dashboard'}
                <ArrowRight className="w-4 h-4" />
              </RippleButton>
            </form>

            <div className="mt-5 pt-5 border-t border-sky-500/15 space-y-2.5">
              <RippleButton
                type="button"
                variant="glass"
                size="md"
                className="w-full"
                onClick={onDemoLogin}
                disabled={demoLoading}
              >
                {demoLoading ? 'Membuka Demo...' : 'Masuk dengan Akun Demo (Raka Pratama)'}
              </RippleButton>
              <p className="text-[11px] text-center text-[#4B6584] dark:text-sky-200/70">
                Sudah terisi kartu BCA, GoPay, OCBC, portofolio saham, dan riwayat kendaraan.
              </p>
            </div>
          </GlassPanel>
        </motion.div>
      </div>

      <div className="max-w-6xl w-full mx-auto text-center text-xs text-[#4B6584] dark:text-zinc-400 relative z-10">
        <span className="inline-flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5" /> Personal Budgeting
        </span>
      </div>
    </div>
  );
}
