import React, { useEffect, useRef, useState } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function useClickRipple() {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(1);

  const triggerRipple = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 0.6;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = nextId.current++;
    setRipples((prev) => [...prev.slice(-4), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 620);
  };

  const rippleNodes = ripples.map((r) => (
    <span
      key={r.id}
      className="kb-ripple-circle"
      style={{
        left: r.x,
        top: r.y,
        width: r.size,
        height: r.size,
      }}
    />
  ));

  return { triggerRipple, rippleNodes };
}

interface RippleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger' | 'emerald';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function RippleButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  onClick,
  disabled,
  ...rest
}: RippleButtonProps) {
  const { triggerRipple, rippleNodes } = useClickRipple();

  const variantStyles: Record<string, string> = {
    primary: 'kb-btn-primary',
    glass:
      'glass-panel text-[#091D36] dark:text-[#E6F1FF] hover:border-sky-500/40 dark:hover:border-white/40',
    ghost:
      'bg-transparent hover:bg-sky-500/10 text-[#0A2540] dark:text-sky-100 border border-transparent hover:border-sky-500/20',
    danger:
      'bg-gradient-to-r from-rose-600 to-rose-500 text-white shadow-[0_10px_24px_-8px_rgba(225,29,72,0.45)] border border-white/20',
    emerald:
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.45)] border border-white/20',
  };

  const sizeStyles: Record<string, string> = {
    sm: 'px-3.5 py-2 text-xs rounded-xl gap-1.5',
    md: 'px-4.5 py-2.5 text-sm rounded-2xl gap-2',
    lg: 'px-6 py-3.5 text-sm sm:text-base rounded-2xl gap-2.5',
  };

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1.5, scale: 1.01 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      disabled={disabled}
      onClick={(e) => {
        if (!disabled) triggerRipple(e);
        onClick?.(e);
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center font-semibold cursor-pointer select-none transition-colors disabled:opacity-55 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...(rest as any)}
    >
      {rippleNodes}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
}

interface GlassPanelProps extends HTMLMotionProps<'div'> {
  strong?: boolean;
  interactive?: boolean;
  children: React.ReactNode;
}

export function GlassPanel({
  strong = false,
  interactive = false,
  className = '',
  children,
  ...rest
}: GlassPanelProps) {
  return (
    <motion.div
      whileHover={interactive ? { y: -3 } : undefined}
      whileTap={interactive ? { scale: 0.985 } : undefined}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      className={`${strong ? 'glass-panel-strong' : 'glass-panel'} rounded-3xl ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedMoney({
  value,
  compact = false,
  className = '',
}: {
  value: number;
  compact?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;
    const duration = 520;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const abs = Math.abs(display);
  let text = '';
  if (compact && abs >= 1_000_000_000) {
    text = `${display < 0 ? '-' : ''}Rp\u00A0${(abs / 1_000_000_000).toFixed(2)}\u00A0M`;
  } else if (compact && abs >= 1_000_000) {
    text = `${display < 0 ? '-' : ''}Rp\u00A0${(abs / 1_000_000).toFixed(2)}\u00A0Jt`;
  } else {
    const formatted = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(abs));
    text = `${display < 0 ? '-Rp\u00A0' : 'Rp\u00A0'}${formatted}`;
  }

  return <span className={`font-num whitespace-nowrap ${className}`}>{text}</span>;
}

import { ThemeMode } from '../../types';

export function ThemeToggleButton({
  theme,
  onToggle,
  compact = false,
}: {
  theme: ThemeMode;
  onToggle: (target?: ThemeMode) => void;
  compact?: boolean;
}) {
  const { triggerRipple, rippleNodes } = useClickRipple();
  const label =
    theme === 'light' ? 'Putih Biru' : theme === 'dark' ? 'Hitam Biru' : 'Hitam Abu';
  const dotClass =
    theme === 'light'
      ? 'bg-gradient-to-br from-white to-sky-500 border border-sky-400'
      : theme === 'dark'
        ? 'bg-gradient-to-br from-slate-950 to-blue-500 border border-blue-400'
        : 'bg-gradient-to-br from-zinc-950 via-zinc-500 to-white border border-zinc-300';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      whileHover={{ scale: 1.03 }}
      onClick={(e) => {
        triggerRipple(e);
        onToggle();
      }}
      className="relative overflow-hidden glass-panel rounded-2xl px-3 py-2 flex items-center gap-2 text-xs font-semibold cursor-pointer text-[#091D36] dark:text-zinc-100 border border-sky-500/20"
      title="Ganti Tema (Putih Biru / Hitam Biru / Hitam Abu Putih)"
    >
      {rippleNodes}
      <span className={`relative z-10 w-4 h-4 rounded-full shrink-0 shadow-sm ${dotClass}`} />
      {!compact && <span className="relative z-10 hidden sm:inline">{label}</span>}
    </motion.button>
  );
}
