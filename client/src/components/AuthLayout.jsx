import React from 'react';
import { Activity, ShieldCheck, Sun, Moon, Clock, Bot, Languages, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LanguageControl } from './LanguageControl.jsx';

export function AuthLayout({ children, mode = 'login' }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col lg:flex-row">
      {/* Left Split-Screen Clinical Brand Panel */}
      <aside className="hidden lg:flex lg:w-[42%] xl:w-[40%] bg-slate-900 dark:bg-slate-950 border-r border-slate-800 text-white p-10 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1.5px 1.5px, #334155 1px, transparent 0)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center shadow-sm">
              <Activity className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-white">PulseFlow</div>
              <div className="text-xs text-slate-400">{t.hospitalName}</div>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> {t.accreditation} · HIPAA Safeguards
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
              Emergency Triage &amp; Live Queue Command
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Built for high-volume Indian emergency &amp; casualty departments. Prioritize critical patients with ESI 1–5 forecasting, AI-assisted vitals decision support, and multilingual lobby displays for elders.
            </p>
          </div>

          <div className="space-y-3.5 pt-2">
            {[
              {
                icon: Clock,
                title: 'Dynamic Wait-Time Forecasting',
                desc: 'Live recalculation across Casualty, Urgent Care, Pediatrics & Trauma bays.',
              },
              {
                icon: Bot,
                title: 'AI Triage Decision Support',
                desc: 'Groq-powered ESI suggestions with clinical rationale and red-flag alerts.',
              },
              {
                icon: Languages,
                title: 'Multilingual & Senior Friendly',
                desc: 'Hindi, Marathi, Tamil, Bengali & English lobby displays with Senior 60+ readout.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-800/50 border border-slate-800"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-300 flex items-center justify-center shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{item.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 leading-snug">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 space-y-4 pt-8 border-t border-slate-800">
          <Link
            to="/patient"
            className="flex items-center justify-between p-4 rounded-xl bg-teal-600/15 hover:bg-teal-600/25 border border-teal-500/30 transition-colors group"
          >
            <div>
              <div className="text-xs font-bold text-teal-300">Public Waiting Room &amp; Token Tracker</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Patients &amp; families can track wait times without signing in.
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-teal-300 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Emergency Helpline: {t.emergencyNumber}</span>
            <span>© 2026 PulseFlow</span>
          </div>
        </div>
      </aside>

      {/* Right Main Form Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
              <Activity className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-slate-900 dark:text-white">PulseFlow</span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Authorized Clinical &amp; Patient Access</span>
          </div>

          <nav className="flex items-center gap-2 ml-auto flex-wrap">
            <LanguageControl showElderToggle={false} compact />
            <Link
              to="/patient"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors"
            >
              Lobby Board
            </Link>
            <Link
              to="/login"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </Link>
            <Link
              to="/onboarding"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'onboarding'
                  ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Register
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="Toggle theme"
              aria-label="Toggle Light or Dark theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </nav>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
