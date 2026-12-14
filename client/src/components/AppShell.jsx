import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  ListOrdered,
  UserPlus,
  BedDouble,
  BarChart3,
  Tv,
  ShieldCheck,
  HeartPulse,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Ambulance,
  RotateCcw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LanguageControl } from './LanguageControl.jsx';
import { Avatar, Badge, Button } from './ui/index.js';
import { logoutUser } from '../services/api.js';

export function AppShell({
  user,
  departments = [],
  selectedDepartmentId,
  onSelectDepartment,
  socketConnected,
  searchQuery = '',
  onSearchChange,
  notifications = [],
  onClearNotifications,
  onSimulate,
  onReset,
  simulating = false,
  children,
}) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pulseflow-sidebar') === 'collapsed');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('pulseflow-sidebar', collapsed ? 'collapsed' : 'expanded');
  }, [collapsed]);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const roleLower = (user?.role || '').toLowerCase();
  const isPatient = roleLower === 'patient';
  const isAdminOrSupervisor = roleLower.includes('admin') || roleLower.includes('supervisor');

  const navItems = isPatient
    ? [
        { to: '/portal', label: t.navPatientPortal, icon: HeartPulse },
        { to: '/display', label: t.navDisplay, icon: Tv },
      ]
    : [
        { to: '/dashboard', label: t.navDashboard, icon: LayoutDashboard },
        { to: '/queue', label: t.navQueue, icon: ListOrdered },
        { to: '/intake', label: t.navIntake, icon: UserPlus },
        { to: '/bays', label: t.navBays, icon: BedDouble },
        { to: '/analytics', label: t.navAnalytics, icon: BarChart3 },
        { to: '/display', label: t.navDisplay, icon: Tv },
        ...(isAdminOrSupervisor ? [{ to: '/audit', label: t.navAudit, icon: ShieldCheck }] : []),
      ];

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => isMobile && setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                isActive
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/70'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`
            }
            title={collapsed && !isMobile ? item.label : undefined}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col sticky top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-200 shrink-0 z-30 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="h-14 px-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white shrink-0 shadow-xs">
              <Activity className="w-4 h-4 stroke-[2.5]" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  PulseFlow
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Indraprastha Care · Delhi
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderNavLinks(false)}

        {/* Sidebar Bottom Emergency / Quick Sim */}
        {!collapsed && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            {!isPatient && onSimulate && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Live Simulation
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    className="flex-1 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/60"
                    disabled={simulating}
                    onClick={() => onSimulate('ambulance')}
                  >
                    <Ambulance className="w-3 h-3" /> +108 EMS
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onSimulate('walkin')}
                    disabled={simulating}
                  >
                    +Walk-in
                  </Button>
                </div>
                {isAdminOrSupervisor && onReset && (
                  <Button size="xs" variant="ghost" className="w-full" onClick={onReset}>
                    <RotateCcw className="w-3 h-3" /> Reset Seed Queue
                  </Button>
                )}
              </div>
            )}
            <div className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>{t.accreditation}</span>
              <span className="font-mono font-bold text-teal-700 dark:text-teal-400">108/112</span>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                  <Activity className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold">PulseFlow</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            {!isPatient && onSearchChange && (
              <div className="relative max-w-xs w-full hidden sm:block">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search token, complaint, bay..."
                  aria-label="Global queue search"
                  className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                />
              </div>
            )}

            {/* Department Selector */}
            {departments.length > 0 && (
              <select
                value={selectedDepartmentId}
                onChange={(e) => onSelectDepartment?.(e.target.value)}
                aria-label="Active department"
                className="h-8 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
              >
                <option value="all">All Units ({departments.length})</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:block">
              <LanguageControl showElderToggle={isPatient} compact />
            </div>

            {/* Connection Status */}
            <Badge variant={socketConnected ? 'success' : 'warning'} className="hidden sm:inline-flex">
              {socketConnected ? (
                <>
                  <Wifi className="w-3 h-3" aria-hidden="true" /> Live
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" aria-hidden="true" /> Reconnecting
                </>
              )}
            </Badge>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-teal-600" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-elevated z-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Live Events</span>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearNotifications}
                        className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">No recent alerts</div>
                    ) : (
                      notifications.map((n, idx) => (
                        <div key={n.id || idx} className="px-3.5 py-2.5 text-xs">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{n.message}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{n.time}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light or Dark mode"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="User menu"
              >
                <Avatar name={user?.name} size="sm" status="on_duty" />
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight max-w-[120px] truncate">
                    {user?.name || 'Clinician'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    {user?.role || 'Staff'}
                  </div>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-elevated z-50 p-2 space-y-1">
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{user?.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                    <Badge variant="primary" className="mt-1.5">{user?.role}</Badge>
                  </div>
                  <div className="xl:hidden px-2 py-1.5">
                    <LanguageControl showElderToggle={true} compact />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/patient');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Tv className="w-3.5 h-3.5" /> Public Lobby Kiosk
                  </button>
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

