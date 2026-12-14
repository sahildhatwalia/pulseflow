import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Input, Alert } from '../components/ui/index.js';
import { loginUser } from '../services/api.js';
import { Lock, Mail, ArrowRight, Eye, EyeOff, Shield, Stethoscope, HeartPulse, UserCheck, Building2, User } from 'lucide-react';

const DEMO_ROLES = [
  {
    id: 'admin',
    icon: Shield,
    label: 'Administrator',
    desc: 'Full command, overrides, audit logs',
    email: 'admin@pulseflow.health',
  },
  {
    id: 'supervisor',
    icon: Building2,
    label: 'Clinical Supervisor',
    desc: 'Department staffing & oversight',
    email: 'supervisor@pulseflow.health',
  },
  {
    id: 'doctor',
    icon: Stethoscope,
    label: 'Physician (MD)',
    desc: 'Live queue, vitals & exam bays',
    email: 'doctor@pulseflow.health',
  },
  {
    id: 'nurse',
    icon: HeartPulse,
    label: 'Charge Nurse',
    desc: 'Intake, AI triage & room placement',
    email: 'nurse@pulseflow.health',
  },
  {
    id: 'reception',
    icon: UserCheck,
    label: 'Receptionist',
    desc: 'Registration & token dispatch',
    email: 'reception@pulseflow.health',
  },
  {
    id: 'patient',
    icon: User,
    label: 'Patient Portal',
    desc: 'Personal queue & self check-in',
    email: 'patient@pulseflow.health',
  },
];

export default function Login() {
  const [selectedRole, setSelectedRole] = useState(DEMO_ROLES[0]);
  const [email, setEmail] = useState(DEMO_ROLES[0].email);
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const intendedFrom =
    location.state?.from?.pathname ||
    new URLSearchParams(location.search).get('next');

  const getDefaultRouteForRole = (roleName = '') => {
    const lower = roleName.toLowerCase();
    if (lower === 'patient') return '/portal';
    return '/dashboard';
  };

  const selectRole = (role) => {
    setSelectedRole(role);
    setEmail(role.email);
    setPassword('Password@123');
    setError('');
  };

  const performLogin = async (targetEmail, targetPassword) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await loginUser(targetEmail.trim(), targetPassword);
      const targetPath =
        intendedFrom && intendedFrom !== '/login'
          ? intendedFrom
          : getDefaultRouteForRole(data?.user?.role);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    await performLogin(email, password);
  };

  return (
    <AuthLayout mode="login">
      <div className="w-full max-w-lg space-y-5">
        {/* Mobile Patient Kiosk Banner */}
        <div className="lg:hidden bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-xl p-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-teal-900 dark:text-teal-200">Patient or Family Member?</div>
            <div className="text-[11px] text-teal-700 dark:text-teal-400">Track wait times &amp; token status without login</div>
          </div>
          <Button size="sm" onClick={() => navigate('/patient')}>
            Lobby Board <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Sign in to PulseFlow
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select a hospital role to prefill demo credentials or enter your registered account.
          </p>
        </div>

        {/* Demo Identity Selector */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Hospital Role Profiles
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
              Pass: Password@123
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DEMO_ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole.id === role.id;
              return (
                <div
                  key={role.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => selectRole(role)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectRole(role);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer group flex flex-col justify-between gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-950/30 ring-1 ring-teal-600/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`p-1.5 rounded-lg ${
                        isSelected
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectRole(role);
                        performLogin(role.email, 'Password@123');
                      }}
                      className="text-[10px] font-bold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                    >
                      Quick Sign-In →
                    </button>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                      {role.label}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {role.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Login Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-surface">
          {error && (
            <Alert type="error" className="mb-4">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              name="email"
              type="email"
              label="Work or Patient Email"
              placeholder="name@pulseflow.health"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              name="password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              placeholder="Enter your password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between pt-1 gap-3">
              <Button type="submit" className="flex-1" size="lg" isLoading={isLoading}>
                Sign In <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>New clinician or patient?</span>
            <Link to="/onboarding" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
              Create account via Onboarding →
            </Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
