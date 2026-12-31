import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  FileText,
  Lock,
  PieChart,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Wrench,
} from 'lucide-react';
import { RippleButton, GlassPanel, ThemeToggleButton, useClickRipple } from '../components/ui/GlassPrimitives';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ThemeMode } from '../types';
import { formatIDR } from '../lib/format';

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: (target?: ThemeMode) => void;
  onNavigateAuth: (mode: 'signin' | 'signup') => void;
  onDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

const HERO_SLIDES = [
  {
    badge: 'Personal Budgeting',
    titlePrefix: 'Satu Ruang Tenang untuk',
    titleHighlight: 'Rekening, Saham & Anggaran.',
    subtitle:
      'Satukan kartu BCA, GoPay, OCBC, tabungan saham, serta perawatan motor dan mobil dalam tampilan kaca yang bersih, halus, dan nyaman digunakan setiap hari.',
  },
  {
    badge: 'Kartu Geser & Saldo Gabungan',
    titlePrefix: 'Pantau Total Saldo',
    titleHighlight: 'dan Geser Antar Kartu dengan Mulus.',
    subtitle:
      'Cek seluruh saldo gabungan di satu pandangan, geser kartu BCA, GoPay, OCBC, dan Kartu Saham, lalu transfer antar rekening dalam beberapa ketukan.',
  },
  {
    badge: 'Riwayat & Garasi Lengkap',
    titlePrefix: 'Semua Mutasi Tercatat Rapi',
    titleHighlight: 'Hingga Tanggal & Jamnya.',
    subtitle:
      'Mulai dari pemasukan, belanja harian, dividen saham, hingga kilometer servis motor dan mobil tersusun teratur dalam satu buku riwayat.',
  },
];

const PREVIEW_CARDS = [
  {
    key: 'bca',
    title: 'Kartu BCA',
    subtitle: 'Tahapan',
    balance: 24850000,
    number: '•••• 3402',
    gradient: 'from-[#0a4b99] via-[#1666c4] to-[#0d3b7a]',
    noirGradient: 'from-[#1f1f24] via-[#27272d] to-[#111114]',
    badge: 'BCA',
  },
  {
    key: 'gopay',
    title: 'GoPay Wallet',
    subtitle: 'Dompet Digital',
    balance: 2345000,
    number: '•••• 9210',
    gradient: 'from-[#0277b5] via-[#0ea5e9] to-[#0369a1]',
    noirGradient: 'from-[#26262b] via-[#34343b] to-[#141417]',
    badge: 'GoPay',
  },
  {
    key: 'ocbc',
    title: 'Kartu OCBC',
    subtitle: 'Nyala',
    balance: 18200000,
    number: '•••• 1185',
    gradient: 'from-[#0d1d3a] via-[#173266] to-[#0b162e]',
    noirGradient: 'from-[#141417] via-[#1d1d22] to-[#09090b]',
    badge: 'OCBC',
  },
  {
    key: 'saham',
    title: 'Kartu Saham Saya',
    subtitle: '4 Emiten Pilihan',
    balance: 32735000,
    number: 'BBCA · BBRI · BMRI',
    gradient: 'from-[#0b254f] via-[#133b7a] to-[#0a4d8c]',
    noirGradient: 'from-[#16161a] via-[#222228] to-[#09090b]',
    badge: 'Saham',
  },
];

const QUICK_ACCESS_ITEMS = [
  {
    id: 'cards',
    icon: CreditCard,
    title: 'Kartu BCA · GoPay · OCBC',
    desc: 'Geser antar kartu dengan mulus dan lihat total saldo gabungan dalam sekejap.',
  },
  {
    id: 'history',
    icon: FileText,
    title: 'Riwayat Transaksi Detail',
    desc: 'Semua catatan pemasukan, pengeluaran, dan transfer tersusun lengkap beserta jam & tanggal.',
  },
  {
    id: 'stocks',
    icon: TrendingUp,
    title: 'Tabungan & Dividen Saham',
    desc: 'Pantau jumlah lot, modal beli, harga terkini, dan dividen yang sudah Anda terima.',
  },
  {
    id: 'garage',
    icon: Wrench,
    title: 'Garasi Motor & Mobil',
    desc: 'Catat bengkel, jarak tempuh kilometer, biaya sparepart, jasa, dan jadwal servis berikutnya.',
  },
  {
    id: 'budget',
    icon: PieChart,
    title: 'Anggaran & Target Dana',
    desc: 'Atur batas pengeluaran bulanan per kategori dan pantau target dana darurat Anda.',
  },
  {
    id: 'themes',
    icon: ShieldCheck,
    title: '3 Tema Kaca Elegan',
    desc: 'Pilih nuansa Putih Biru, Hitam Biru, atau Hitam · Abu · Putih sesuai suasana hati Anda.',
  },
];

export function LandingPage({
  theme,
  onToggleTheme,
  onNavigateAuth,
  onDemoLogin,
  demoLoading,
}: LandingPageProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [previewCardIdx, setPreviewCardIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'cards' | 'history' | 'stocks' | 'garage'>('cards');
  const [monthlySave, setMonthlySave] = useState(3000000);
  const [annualReturn, setAnnualReturn] = useState(12);
  const { triggerRipple, rippleNodes } = useClickRipple();

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const totalCombinedPreview = PREVIEW_CARDS.reduce((s, c) => s + c.balance, 0);
  const isNoir = theme === 'noir';

  const calcProjection = (years: number) => {
    const months = years * 12;
    const r = annualReturn / 100 / 12;
    if (r === 0) return monthlySave * months;
    return Math.round(monthlySave * ((Math.pow(1 + r, months) - 1) / r));
  };

  const proj1Y = calcProjection(1);
  const proj3Y = calcProjection(3);
  const proj5Y = calcProjection(5);

  return (
    <div className="min-h-screen kb-mesh-bg relative overflow-hidden">
      <div className="pointer-events-none fixed -top-32 -left-24 w-[440px] h-[440px] rounded-full bg-sky-400/18 dark:bg-white/6 blur-3xl" />
      <div className="pointer-events-none fixed top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-[#0060AF]/14 dark:bg-blue-500/12 blur-3xl" />

      {/* Top Floating Glass Navbar */}
      <header className="sticky top-0 z-40 px-2.5 sm:px-8 pt-2.5 sm:pt-3">
        <div className="max-w-7xl mx-auto glass-panel-strong rounded-3xl px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <BrandLogo size={32} theme={theme} className="sm:w-[38px] sm:h-[38px]" />
            <div className="min-w-0">
              <span className="font-display font-bold text-xs sm:text-lg tracking-tight text-[#08203E] dark:text-white block leading-tight truncate">
                Personal Budgeting
              </span>
              <p className="text-[11px] text-[#4B6584] dark:text-zinc-400 hidden sm:block mt-1">
                Rekening BCA, GoPay, OCBC, Saham &amp; Garasi
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#18385E] dark:text-zinc-200">
            <a href="#layanan" className="hover:text-[#0060AF] dark:hover:text-white transition-colors">
              Layanan
            </a>
            <a href="#produk" className="hover:text-[#0060AF] dark:hover:text-white transition-colors">
              Fitur Utama
            </a>
            <a href="#simulasi" className="hover:text-[#0060AF] dark:hover:text-white transition-colors">
              Simulasi Saham
            </a>
            <a href="#keamanan" className="hover:text-[#0060AF] dark:hover:text-white transition-colors">
              Tentang
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggleButton theme={theme} onToggle={onToggleTheme} compact />
            <RippleButton variant="glass" size="sm" className="!px-2.5 !py-1.5 sm:!px-3.5 sm:!py-2" onClick={() => onNavigateAuth('signin')}>
              Masuk
            </RippleButton>
            <RippleButton variant="primary" size="sm" className="!px-2.5 !py-1.5 sm:!px-3.5 sm:!py-2" onClick={() => onNavigateAuth('signup')}>
              Daftar
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </RippleButton>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slideIdx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28 }}
                className="space-y-4"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs font-semibold text-[#005BAE] dark:text-zinc-100">
                  <BrandLogo size={18} theme={theme} />
                  <span>{currentSlide.badge}</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.15] tracking-tight text-[#071B34] dark:text-white">
                  {currentSlide.titlePrefix}{' '}
                  <span
                    className={
                      isNoir
                        ? 'text-zinc-300 underline decoration-zinc-500/60 underline-offset-8'
                        : 'bg-gradient-to-r from-[#0052A3] via-[#0077E6] to-[#00A8E8] dark:from-sky-300 dark:to-blue-400 bg-clip-text text-transparent'
                    }
                  >
                    {currentSlide.titleHighlight}
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#415C7C] dark:text-zinc-300 leading-relaxed max-w-xl">
                  {currentSlide.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <RippleButton variant="primary" size="lg" onClick={() => onNavigateAuth('signup')}>
                Mulai Buat Akun
                <ArrowRight className="w-4 h-4" />
              </RippleButton>
              <RippleButton variant="glass" size="lg" onClick={onDemoLogin} disabled={demoLoading}>
                {demoLoading ? 'Membuka Demo...' : 'Lihat Dashboard Demo'}
              </RippleButton>
            </div>

            {/* Quick Highlight Stats */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1 max-w-lg">
              <div className="glass-panel rounded-2xl p-2.5 sm:p-3">
                <p className="font-num font-bold text-xs sm:text-base text-[#081F3D] dark:text-white">3 Kartu</p>
                <p className="text-[10px] sm:text-[11px] text-[#4B6584] dark:text-zinc-400">BCA · GoPay · OCBC</p>
              </div>
              <div className="glass-panel rounded-2xl p-2.5 sm:p-3">
                <p className="font-num font-bold text-xs sm:text-base text-[#081F3D] dark:text-white">Saham</p>
                <p className="text-[10px] sm:text-[11px] text-[#4B6584] dark:text-zinc-400">Lot &amp; dividen</p>
              </div>
              <div className="glass-panel rounded-2xl p-2.5 sm:p-3">
                <p className="font-num font-bold text-xs sm:text-base text-[#081F3D] dark:text-white">Garasi</p>
                <p className="text-[10px] sm:text-[11px] text-[#4B6584] dark:text-zinc-400">Beat &amp; Sigra</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                  className="w-9 h-9 rounded-xl glass-panel flex items-center justify-center hover:border-sky-500/40 cursor-pointer"
                  aria-label="Slide Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 px-2">
                  {HERO_SLIDES.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIdx(i)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        i === slideIdx ? 'w-7 bg-[#0060AF] dark:bg-white' : 'w-2 bg-sky-500/30 dark:bg-white/25'
                      }`}
                      aria-label={`Slide ${i + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                  className="w-9 h-9 rounded-xl glass-panel flex items-center justify-center hover:border-sky-500/40 cursor-pointer"
                  aria-label="Slide Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs font-medium text-[#476282] dark:text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  3 Pilihan Tema Elegan
                </span>
              </div>
            </div>
          </div>

          {/* Right Hero: Interactive Finora-style Showcase + Centered Peeking Card Deck */}
          <div className="lg:col-span-6">
            <GlassPanel strong className="overflow-hidden rounded-[32px]">
              <div className="kb-hero-surface p-5 sm:p-6 text-white space-y-5 relative">
                <div className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full bg-white/12 blur-3xl" />

                {/* App Preview Top Bar */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-xs font-bold shrink-0">
                      RP
                    </div>
                    <span className="font-display font-semibold text-xs sm:text-base leading-tight">
                      Good Morning, Raka Pratama
                    </span>
                  </div>

                  {/* Interactive 3-Theme Dots right inside preview */}
                  <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-2.5 py-1.5 rounded-full">
                    <button
                      type="button"
                      onClick={() => onToggleTheme('light')}
                      title="Tema Putih Biru"
                      className={`w-4 h-4 rounded-full bg-gradient-to-br from-white to-sky-400 border cursor-pointer transition-transform ${
                        theme === 'light' ? 'scale-125 border-white' : 'border-white/40 opacity-75'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => onToggleTheme('dark')}
                      title="Tema Hitam Biru"
                      className={`w-4 h-4 rounded-full bg-gradient-to-br from-slate-950 to-blue-500 border cursor-pointer transition-transform ${
                        theme === 'dark' ? 'scale-125 border-white' : 'border-white/40 opacity-75'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => onToggleTheme('noir')}
                      title="Tema Hitam Abu Putih"
                      className={`w-4 h-4 rounded-full bg-gradient-to-br from-black via-zinc-500 to-white border cursor-pointer transition-transform ${
                        theme === 'noir' ? 'scale-125 border-white' : 'border-white/40 opacity-75'
                      }`}
                    />
                  </div>
                </div>

                {/* Total Balance */}
                <div className="relative z-10 flex items-end justify-between gap-2">
                  <div className="space-y-1.5">
                    <p className="text-xs text-white/80 inline-flex items-center gap-1.5">
                      Total Saldo <Eye className="w-3.5 h-3.5 opacity-80" />
                    </p>
                    <p className="font-num text-2xl sm:text-4xl font-extrabold tracking-tight mt-0.5 whitespace-nowrap">
                      {formatIDR(totalCombinedPreview)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-semibold text-emerald-100">
                        +Rp 12,5 jt masuk
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-400/20 border border-rose-300/30 text-[10px] font-semibold text-rose-100">
                        -Rp 4,2 jt keluar
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/18 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0">
                    3 Kartu · Saham
                  </span>
                </div>

                {/* Centered Peeking Horizontal Card Deck inside Hero */}
                <div className="relative flex items-center justify-center h-[178px] overflow-hidden pt-1">
                  {PREVIEW_CARDS.map((card, idx) => {
                    const offset = idx - previewCardIdx;
                    const absOffset = Math.abs(offset);
                    const isCenter = offset === 0;
                    return (
                      <motion.div
                        key={card.key}
                        initial={false}
                        animate={{
                          x: `${offset * 90}%`,
                          scale: isCenter ? 1 : absOffset === 1 ? 0.88 : 0.78,
                          opacity: isCenter ? 1 : absOffset === 1 ? 0.92 : 0,
                        }}
                        transition={{ type: 'spring', stiffness: 260, damping: 28, mass: 0.9 }}
                        style={{
                          zIndex: isCenter ? 20 : absOffset === 1 ? 10 : 1,
                          pointerEvents: absOffset <= 1 ? 'auto' : 'none',
                          willChange: 'transform, opacity',
                        }}
                        onClick={() => setPreviewCardIdx(idx)}
                        className={`absolute w-full max-w-[255px] sm:max-w-[295px] rounded-[22px] p-4.5 text-white bg-gradient-to-br ${
                          isNoir ? card.noirGradient : card.gradient
                        } shadow-xl border border-white/30 select-none cursor-pointer`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold">
                            {card.badge}
                          </span>
                          <span className="text-[11px] text-white/80">{card.subtitle}</span>
                        </div>
                        <p className="text-xs text-white/75 mt-5">{card.title}</p>
                        <p className="font-num text-2xl font-bold mt-0.5">{formatIDR(card.balance)}</p>
                        <p className="font-num text-[11px] text-white/75 mt-2 pt-2 border-t border-white/15">
                          {card.number}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Dots + Label Pills */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    {PREVIEW_CARDS.map((c, idx) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setPreviewCardIdx(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === previewCardIdx ? 'w-6 bg-white' : 'w-2 bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {PREVIEW_CARDS.map((c, idx) => (
                      <button
                        key={`lpill-${c.key}`}
                        type="button"
                        onClick={() => setPreviewCardIdx(idx)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                          idx === previewCardIdx ? 'bg-white text-slate-950' : 'bg-white/15 text-white/85 hover:bg-white/25'
                        }`}
                      >
                        {c.badge}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Lower Preview Strip */}
              <div className="px-6 py-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 text-[#4B6584] dark:text-zinc-300 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Bike className="w-3.5 h-3.5 text-[#0060AF] dark:text-white" /> Servis Motor
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-[#0060AF] dark:text-white" /> Servis Mobil
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#0060AF] dark:text-white" /> Saham
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onDemoLogin}
                  className="font-semibold text-[#0060AF] dark:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Coba Sekarang →
                </button>
              </div>
            </GlassPanel>
          </div>
        </div>
      </section>

      {/* Akses Cepat Layanan */}
      <section id="layanan" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#0060AF] dark:text-zinc-300">
              Layanan Lengkap
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#081D36] dark:text-white mt-1">
              Semua Kebutuhan Keuangan Pribadi dalam Satu Tempat
            </h2>
          </div>
          <RippleButton variant="glass" size="sm" onClick={() => onNavigateAuth('signup')}>
            Buat Akun Gratis
            <ArrowRight className="w-3.5 h-3.5" />
          </RippleButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_ACCESS_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={(e) => {
                  triggerRipple(e);
                  if (item.id === 'cards' || item.id === 'history' || item.id === 'stocks' || item.id === 'garage') {
                    setActiveTab(item.id);
                    document.getElementById('produk')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="relative overflow-hidden glass-panel rounded-3xl p-5 cursor-pointer group border border-sky-500/15 dark:border-white/15 hover:border-sky-500/40 transition-colors"
              >
                {rippleNodes}
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform ${
                      isNoir
                        ? 'bg-gradient-to-br from-zinc-100 to-zinc-300 text-zinc-950'
                        : 'bg-gradient-to-br from-[#005BAE] to-[#0284C7] text-white shadow-blue-600/20'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#081F3D] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4B6584] dark:text-zinc-300 mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Interactive Product Tabs Showcase */}
      <section id="produk" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <GlassPanel strong className="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-sky-500/15 dark:border-white/10">
            <div>
              <p className="text-xs font-semibold text-[#0060AF] dark:text-zinc-300">
                Eksplorasi Fitur
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#081D36] dark:text-white mt-1">
                Dirancang Nyaman untuk Dipakai Setiap Hari
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { key: 'cards', label: 'BCA · GoPay · OCBC' },
                { key: 'history', label: 'Riwayat & Waktu' },
                { key: 'stocks', label: 'Kartu Saham' },
                { key: 'garage', label: 'Motor & Mobil' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key as any)}
                  className={`relative px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    activeTab === t.key
                      ? isNoir
                        ? 'text-zinc-950'
                        : 'text-white'
                      : 'glass-panel text-[#16365B] dark:text-zinc-200 hover:border-sky-400/40'
                  }`}
                >
                  {activeTab === t.key && (
                    <motion.span
                      layoutId="landingProductTab"
                      className={`absolute inset-0 rounded-2xl shadow-md ${
                        isNoir ? 'bg-gradient-to-r from-white to-zinc-300' : 'bg-gradient-to-r from-[#005BAE] to-[#0284C7]'
                      }`}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <AnimatePresence mode="wait">
              {activeTab === 'cards' && (
                <motion.div
                  key="tab-cards"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
                >
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-bold text-[#081F3D] dark:text-white">
                      Saldo Gabungan &amp; Kartu Geser BCA, GoPay, OCBC
                    </h3>
                    <p className="text-sm text-[#4B6584] dark:text-zinc-300 leading-relaxed">
                      Di bagian atas beranda langsung terlihat total saldo gabungan Anda, diikuti kartu BCA, GoPay, OCBC, dan Saham yang tersusun rapi dan dapat digeser satu per satu.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {['BCA Tahapan', 'GoPay', 'OCBC Nyala'].map((label, idx) => (
                      <div
                        key={label}
                        className={`rounded-2xl p-4 text-white shadow-lg ${
                          isNoir
                            ? 'bg-gradient-to-br from-zinc-800 to-zinc-950 border border-white/15'
                            : idx === 0
                              ? 'bg-gradient-to-br from-[#004A98] to-[#008CE0]'
                              : idx === 1
                                ? 'bg-gradient-to-br from-[#0073A8] to-[#00B4D8]'
                                : 'bg-gradient-to-br from-[#0B1C3E] to-[#1E40AF]'
                        }`}
                      >
                        <Wallet className="w-5 h-5 mb-3 opacity-90" />
                        <p className="text-xs font-bold">{label}</p>
                        <p className="text-[11px] opacity-80 mt-1">Geser &amp; Transfer</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'history' && (
                <motion.div
                  key="tab-history"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
                >
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-bold text-[#081F3D] dark:text-white">
                      Riwayat Transaksi Lengkap dengan Jam &amp; Tanggal
                    </h3>
                    <p className="text-sm text-[#4B6584] dark:text-zinc-300 leading-relaxed">
                      Setiap pemasukan, pengeluaran, transfer antar kartu, hingga perawatan kendaraan tersimpan rapi menurut tanggal dan jamnya, serta dapat disaring maupun diunduh ke format spreadsheet.
                    </p>
                  </div>
                  <div className="glass-panel rounded-2xl p-5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white/70 dark:bg-white/5 border border-sky-500/15 dark:border-white/10">
                      <div>
                        <p className="font-bold text-sm">Makan Siang</p>
                        <p className="text-[#4B6584] dark:text-zinc-400">GoPay Wallet · 29 Des 2026, 12:30</p>
                      </div>
                      <span className="font-num font-bold text-rose-500">-Rp 45.000</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white/70 dark:bg-white/5 border border-sky-500/15 dark:border-white/10">
                      <div>
                        <p className="font-bold text-sm">Gaji Bulanan</p>
                        <p className="text-[#4B6584] dark:text-zinc-400">Kartu BCA · 23 Des 2026, 08:15</p>
                      </div>
                      <span className="font-num font-bold text-emerald-500">+Rp 18.500.000</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'stocks' && (
                <motion.div
                  key="tab-stocks"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
                >
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-bold text-[#081F3D] dark:text-white">
                      Kartu Saham &amp; Catatan Tabungan Saham
                    </h3>
                    <p className="text-sm text-[#4B6584] dark:text-zinc-300 leading-relaxed">
                      Lacak akumulasi lot, harga rata-rata beli, total modal yang sudah ditabung di saham, dividen tunai, serta target nabung saham bulanan Anda.
                    </p>
                  </div>
                  <div className="glass-panel rounded-2xl p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#4B6584] dark:text-zinc-400">Contoh Portofolio</p>
                      <p className="text-lg font-bold text-[#081F3D] dark:text-white mt-0.5">
                        BBCA · BBRI · BMRI · TLKM
                      </p>
                      <p className="text-xs font-num text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                        Total Modal: Rp 31.250.000 (+4.75%)
                      </p>
                    </div>
                    <TrendingUp className="w-10 h-10 text-[#0060AF] dark:text-white shrink-0" />
                  </div>
                </motion.div>
              )}

              {activeTab === 'garage' && (
                <motion.div
                  key="tab-garage"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center"
                >
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-bold text-[#081F3D] dark:text-white">
                      Garasi Khusus Servis Motor &amp; Mobil
                    </h3>
                    <p className="text-sm text-[#4B6584] dark:text-zinc-300 leading-relaxed">
                      Catat riwayat servis motor dan mobil lengkap dengan nama bengkel, jarak tempuh kilometer, rincian biaya sparepart dan jasa, serta jadwal servis berikutnya.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="glass-panel rounded-2xl p-4">
                      <Wrench className="w-5 h-5 text-[#0060AF] dark:text-white mb-2" />
                      <p className="font-bold text-sm">Servis Motor</p>
                      <p className="text-xs text-[#4B6584] dark:text-zinc-400 mt-1">14.650 km · AHASS</p>
                    </div>
                    <div className="glass-panel rounded-2xl p-4">
                      <Car className="w-5 h-5 text-[#0060AF] dark:text-white mb-2" />
                      <p className="font-bold text-sm">Servis Mobil</p>
                      <p className="text-xs text-[#4B6584] dark:text-zinc-400 mt-1">32.400 km · Auto2000</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </GlassPanel>
      </section>

      {/* Kalkulator Simulasi Nabung Saham */}
      <section id="simulasi" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-10">
        <GlassPanel className="p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#0060AF] dark:text-zinc-300">
                Simulasi Tabungan Saham
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#081D36] dark:text-white">
                Hitung Perkiraan Nilai Tabungan Saham Anda
              </h2>
              <p className="text-sm text-[#4B6584] dark:text-zinc-300">
                Geser nominal tabungan saham bulanan dari rekening BCA atau OCBC untuk melihat perkiraan nilainya dalam 1, 3, dan 5 tahun.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Tabungan per Bulan</span>
                    <span className="font-num text-[#0060AF] dark:text-white">{formatIDR(monthlySave)}</span>
                  </div>
                  <input
                    type="range"
                    min={500000}
                    max={25000000}
                    step={250000}
                    value={monthlySave}
                    onChange={(e) => setMonthlySave(Number(e.target.value))}
                    className="w-full accent-[#0060AF] dark:accent-white cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Perkiraan Imbal Hasil Tahunan</span>
                    <span className="font-num text-[#0060AF] dark:text-white">{annualReturn}% / tahun</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    step={1}
                    value={annualReturn}
                    onChange={(e) => setAnnualReturn(Number(e.target.value))}
                    className="w-full accent-[#0060AF] dark:accent-white cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: '1 Tahun', val: proj1Y, modal: monthlySave * 12, barH: '38%' },
                { label: '3 Tahun', val: proj3Y, modal: monthlySave * 36, barH: '66%' },
                { label: '5 Tahun', val: proj5Y, modal: monthlySave * 60, barH: '100%' },
              ].map((card) => (
                <div
                  key={card.label}
                  className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between min-h-[145px] sm:min-h-[175px] border border-sky-500/20 dark:border-white/15"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#4B6584] dark:text-zinc-400">Dalam {card.label}</p>
                    <p className="text-lg sm:text-xl font-bold font-num text-[#0059A8] dark:text-white mt-1">
                      {formatIDR(card.val, true)}
                    </p>
                    <p className="text-[11px] font-num text-[#4B6584] dark:text-zinc-400 mt-0.5">
                      Total Setoran: {formatIDR(card.modal, true)}
                    </p>
                  </div>

                  <div className="mt-4 h-20 flex items-end">
                    <motion.div
                      animate={{ height: card.barH }}
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                      className={`w-full rounded-2xl shadow-md ${
                        isNoir
                          ? 'bg-gradient-to-t from-zinc-600 via-zinc-300 to-white'
                          : 'bg-gradient-to-t from-[#0052A3] via-[#0077E6] to-[#38BDF8]'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </GlassPanel>
      </section>

      {/* Footer */}
      <footer id="keamanan" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-12">
        <GlassPanel strong className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-sky-500/15 dark:border-white/10">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={36} theme={theme} />
                <span className="font-display font-bold text-lg text-[#081F3D] dark:text-white">
                  Personal Budgeting
                </span>
              </div>
              <p className="text-sm text-[#4B6584] dark:text-zinc-300 max-w-md leading-relaxed">
                Aplikasi pencatatan keuangan pribadi dalam tampilan Putih Biru, Hitam Biru, dan Hitam · Abu · Putih untuk menyatukan rekening BCA, GoPay, OCBC, saham, dan kendaraan Anda.
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Lock className="w-4 h-4" />
                <span>Kata sandi terenkripsi dan seluruh catatan tersimpan aman.</span>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-bold text-[#081F3D] dark:text-white">Menu Utama</p>
              <ul className="space-y-1.5 text-[#4B6584] dark:text-zinc-300">
                <li>Kartu BCA, GoPay &amp; OCBC</li>
                <li>Riwayat Transaksi Lengkap</li>
                <li>Portofolio &amp; Tabungan Saham</li>
                <li>Garasi Motor &amp; Mobil</li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-bold text-sm text-[#081F3D] dark:text-white">Mulai Sekarang</p>
              <div className="flex flex-col gap-2">
                <RippleButton variant="primary" size="sm" onClick={() => onNavigateAuth('signup')}>
                  Buat Akun Baru
                </RippleButton>
                <RippleButton variant="glass" size="sm" onClick={() => onNavigateAuth('signin')}>
                  Masuk ke Akun
                </RippleButton>
              </div>
            </div>
          </div>

          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#4B6584] dark:text-zinc-400">
            <p>© 2026 Personal Budgeting.</p>
            <p>Indonesia</p>
          </div>
        </GlassPanel>
      </footer>
    </div>
  );
}
