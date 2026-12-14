import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Input, Alert, Card } from '../components/ui/index.js';
import { loginUser } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Shield,
  Stethoscope,
  HeartPulse,
  UserCheck,
  Building2,
  User,
} from 'lucide-react';

const DEMO_ROLES = [
  { id: 'admin', icon: Shield, label: 'Administrator', desc: 'Command, overrides & audit', email: 'admin@pulseflow.health' },
  { id: 'supervisor', icon: Building2, label: 'Supervisor', desc: 'Unit capacity & staffing', email: 'supervisor@pulseflow.health' },
  { id: 'doctor', icon: Stethoscope, label: 'Physician (MD)', desc: 'Queue, vitals & bays', email: 'doctor@pulseflow.health' },
  { id: 'nurse', icon: HeartPulse, label: 'Charge Nurse', desc: 'Intake & triage desk', email: 'nurse@pulseflow.health' },
  { id: 'reception', icon: UserCheck, label: 'Receptionist', desc: 'Registration & tokens', email: 'reception@pulseflow.health' },
  { id: 'patient', icon: User, label: 'Patient Portal', desc: 'Personal token view', email: 'patient@pulseflow.health' },
];

export default function Login() {
  const { copy } = useLanguage();
  const [selectedRole, setSelectedRole] = useState(DEMO_ROLES[0]);
  const [email, setEmail] = useState(DEMO_ROLES[0].email);
  const [password, setPassword] = useState('Password@123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const intendedFrom =
    location.state?.from?.pathname || new URLSearchParams(location.search).get('next');

  const getDefaultRouteForRole = (roleName = '') => {
    return roleName.toLowerCase() === 'patient' ? '/portal' : '/dashboard';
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
      setError(err.message || 'Sign in failed. Please check your email and password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Both email and password are required.');
      return;
    }
    await performLogin(email, password);
  };

  return (
    <AuthLayout mode="login">
      <div className="w-full max-w-[600px] space-y-6">
        {/* Mobile Token Checker Banner */}
        <div className="lg:hidden rounded-card border border-line bg-soft p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[15px] font-bold text-ink">Checking your wait time?</div>
            <div className="text-[14px] text-muted">No login needed on the public board</div>
          </div>
          <Button size="sm" onClick={() => navigate('/check-token')}>
            Check Token
          </Button>
        </div>

        <div>
          <h2 className="text-[30px] font-bold text-ink tracking-tight">{copy.auth.signInTitle}</h2>
          <p className="text-[16px] text-muted mt-1">{copy.auth.signInSubtitle}</p>
        </div>

        {/* Role Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold text-ink">Hospital demo profiles</span>
            <span className="text-[14px] text-muted font-mono">Pass: Password@123</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DEMO_ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole.id === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => selectRole(role)}
                  className={`p-3.5 rounded-card border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-primary bg-[#dcedea] dark:bg-soft'
                      : 'border-line bg-surface hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={`w-8 h-8 rounded-control flex items-center justify-center border ${
                        isSelected
                          ? 'bg-[#cbe3dc] dark:bg-primary/20 border-primary/40 text-primary'
                          : 'bg-[#fbf4f0] dark:bg-bg border-[#ebd6ca] dark:border-line text-[#b86744] dark:text-accent'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <span
                      className={`text-[13px] font-bold ${
                        isSelected ? 'text-primary' : 'text-ink/80'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                    </span>
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-ink leading-tight">{role.label}</div>
                    <div className="text-[13px] text-muted mt-0.5 line-clamp-1">{role.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Login Form Card */}
        <Card padding="p-6" className="space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              name="email"
              type="email"
              label={copy.auth.emailLabel}
              placeholder="name@pulseflow.health"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              name="password"
              type={showPassword ? 'text' : 'password'}
              label={copy.auth.passwordLabel}
              placeholder="Enter your password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-muted hover:text-ink p-1.5 rounded-control cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              required
            />

            <Button
              type="submit"
              className="w-full h-12 bg-[#2b6851] hover:bg-[#235643] dark:bg-primary dark:text-[#0e1b1d] text-white text-[16px]"
              loading={isLoading}
            >
              <span>{copy.auth.signInButton}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted">
            <span>New clinician or patient?</span>
            <Link to="/onboarding" className="font-bold text-primary hover:underline">
              Create account via Register →
            </Link>
          </div>
        </Card>
      </div>
    </AuthLayout>
  );
}
