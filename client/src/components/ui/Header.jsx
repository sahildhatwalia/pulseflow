import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Activity, Menu, X, ArrowRight } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle.jsx';
import { LanguageControl } from '../LanguageControl.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { getStoredUser } from '../ProtectedRoute.jsx';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { copy } = useLanguage();
  const storedUser = getStoredUser();

  const navLinks = [
    { to: '/check-token', label: copy.nav.checkToken, end: false },
    { to: '/departments', label: copy.nav.departmentWaits },
    { to: '/plan-visit', label: copy.nav.planVisit },
  ];

  const staffTarget = storedUser
    ? (storedUser.role || '').toLowerCase() === 'patient'
      ? '/portal'
      : '/dashboard'
    : '/login';

  const staffLabel = storedUser ? copy.nav.staffDashboard : copy.nav.staffLogin;

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 min-w-0 group">
          <div className="w-10 h-10 rounded-control bg-primary text-white dark:text-[#0e1b1d] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-[18px] font-bold text-ink leading-tight truncate">
              {copy.brand.name}
            </div>
            <div className="text-[13px] text-muted leading-tight truncate">
              {copy.brand.hospital} · {copy.brand.city}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1.5" aria-label="Public patient navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3 py-2 rounded-control text-[15px] font-bold transition-colors ${
                  isActive
                    ? 'bg-soft text-primary border border-primary/30'
                    : 'text-muted hover:text-ink hover:bg-soft/60 border border-transparent'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <LanguageControl showElderToggle={false} compact />
          </div>
          <ThemeToggle />
          <Link
            to={staffTarget}
            className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-control bg-primary text-white dark:text-[#0e1b1d] text-[15px] font-bold hover:opacity-90 transition-opacity"
          >
            <span>{staffLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-control border border-line bg-surface text-ink hover:bg-soft cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {menuOpen && (
        <div className="lg:hidden border-t border-line bg-surface px-4 py-3 space-y-2">
          <div className="sm:hidden pb-1">
            <LanguageControl showElderToggle={false} compact />
          </div>
          <nav className="flex flex-col gap-1" aria-label="Mobile public navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 rounded-control text-[16px] font-bold transition-colors ${
                    isActive
                      ? 'bg-soft text-primary border border-primary/30'
                      : 'text-ink hover:bg-soft/60 border border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to={staffTarget}
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-between px-3.5 py-2.5 rounded-control bg-primary text-white dark:text-[#0e1b1d] text-[16px] font-bold"
            >
              <span>{staffLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
