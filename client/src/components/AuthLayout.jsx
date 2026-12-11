import React, { useState, useEffect } from 'react';
import { Activity, ShieldCheck, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AuthLayout({ children, mode = 'login' }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('pulseflow-theme') || 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('pulseflow-theme', theme);
  }, [theme]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col relative overflow-x-hidden transition-colors duration-200">
      {/* Subtle background grid */}
      <div
        className="absolute inset-0 z-0 opacity-35 dark:opacity-15 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at 1.5px 1.5px, #94a3b8 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Header */}
      <header className="z-10 relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-teal-600 to-cyan-500 flex items-center justify-center text-white shadow-sm shrink-0">
            <Activity className="w-4.5 h-4.5" />
          </div>
          <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            Hospital Queue Prediction System
          </span>
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-full shrink-0">
            <ShieldCheck className="w-3 h-3" /> HIPAA Compliant
          </span>
        </div>

        <nav className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold shrink-0">
          <Link
            to="/patient"
            className="hidden sm:inline-flex px-3 py-1.5 rounded-lg text-teal-700 dark:text-cyan-300 hover:bg-teal-50 dark:hover:bg-cyan-950/50 transition-colors"
          >
            Patient Lobby
          </Link>
          <Link
            to="/login"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              mode === 'login'
                ? 'bg-teal-50 dark:bg-slate-800 text-teal-800 dark:text-cyan-300 border border-teal-200 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Sign In
          </Link>
          <Link
            to="/onboarding"
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              mode === 'onboarding'
                ? 'bg-teal-50 dark:bg-slate-800 text-teal-800 dark:text-cyan-300 border border-teal-200 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Register
          </Link>
          <button
            type="button"
            onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Toggle Light / Dark Mode"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>
        </nav>
      </header>

      {/* Main */}
      <main className="z-10 relative flex-1 flex items-center justify-center px-4 py-8 sm:py-10">
        {children}
      </main>

      {/* Footer */}
      <footer className="z-10 relative px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/40">
        <span>© 2026 Hospital Queue Prediction System · St. Jude Metropolitan Academic Health</span>
        <div className="flex gap-4">
          <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Privacy</a>
          <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Terms</a>
          <a href="#" className="hover:text-slate-800 dark:hover:text-slate-200 transition-colors">Support</a>
        </div>
      </footer>
    </div>
  );
}
