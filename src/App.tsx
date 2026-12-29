import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DashboardPayload, ThemeMode } from './types';
import { apiFetch, getStoredToken, setStoredToken } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AppShell } from './pages/AppShell';
import { BrandLogo } from './components/ui/BrandLogo';

type ScreenRoute = 'landing' | 'signin' | 'signup' | 'app';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('kasbiru_theme');
      if (saved === 'dark' || saved === 'noir') return saved;
      return 'light';
    } catch {
      return 'light';
    }
  });

  const [screen, setScreen] = useState<ScreenRoute>('landing');
  const [booting, setBooting] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark', 'noir');
    root.classList.add(theme);
    try {
      localStorage.setItem('kasbiru_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const loadDashboard = async () => {
    const data = await apiFetch<DashboardPayload>('/api/dashboard');
    setDashboard(data);
    const pref = data?.user?.preferredTheme;
    if (pref === 'dark' || pref === 'light' || pref === 'noir') {
      setTheme(pref);
    }
    return data;
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = getStoredToken();
        if (!token) {
          setBooting(false);
          return;
        }
        await loadDashboard();
        setScreen('app');
      } catch {
        setStoredToken(null);
        setScreen('landing');
      } finally {
        setBooting(false);
      }
    };
    bootstrap();
  }, []);

  const handleToggleTheme = async (targetTheme?: ThemeMode) => {
    const order: ThemeMode[] = ['light', 'dark', 'noir'];
    const next: ThemeMode = targetTheme || order[(order.indexOf(theme) + 1) % order.length];
    setTheme(next);
    if (screen === 'app' && dashboard) {
      try {
        await apiFetch('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify({ preferredTheme: next }),
        });
      } catch {
        // ignore if offline
      }
    }
  };

  const handleAuthSuccess = async () => {
    await loadDashboard();
    setScreen('app');
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const res = await apiFetch('/api/auth/demo', { method: 'POST' });
      setStoredToken(res.token);
      await loadDashboard();
      setScreen('app');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/signout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setDashboard(null);
    setScreen('landing');
  };

  if (booting) {
    return (
      <div className="min-h-screen kb-mesh-bg flex items-center justify-center p-6">
        <div className="glass-panel-strong rounded-3xl px-8 py-6 text-center space-y-3 flex flex-col items-center">
          <BrandLogo size={48} theme={theme} className="animate-pulse" />
          <p className="text-sm font-bold text-[#081F3D] dark:text-white">Menyiapkan Personal Budgeting...</p>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {screen === 'landing' && (
        <motion.div
          key="screen-landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <LandingPage
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onNavigateAuth={(mode) => setScreen(mode)}
            onDemoLogin={handleDemoLogin}
            demoLoading={demoLoading}
          />
        </motion.div>
      )}

      {(screen === 'signin' || screen === 'signup') && (
        <motion.div
          key={`screen-${screen}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22 }}
        >
          <AuthPage
            initialMode={screen}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onBackLanding={() => setScreen('landing')}
            onAuthSuccess={handleAuthSuccess}
            onDemoLogin={handleDemoLogin}
            demoLoading={demoLoading}
          />
        </motion.div>
      )}

      {screen === 'app' && dashboard && (
        <motion.div
          key="screen-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <AppShell
            dashboard={dashboard}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onRefresh={async () => {
              await loadDashboard();
            }}
            onSignOut={handleSignOut}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default App;
