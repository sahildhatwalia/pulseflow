import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Button, Input, Select, Alert } from '../components/ui/index.js';
import { RoleCard, Stepper } from '../components/Cards.jsx';
import { registerUser } from '../services/api.js';
import { User, Building, ArrowRight, Stethoscope, Eye, EyeOff } from 'lucide-react';

const STEPS = [
  { id: 'role', title: 'Select Role' },
  { id: 'verify', title: 'Identity Verification' },
  { id: 'facility', title: 'Facility & Unit' },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();

  let currentStep = 0;
  if (location.pathname === '/onboarding/verify') currentStep = 1;
  if (location.pathname === '/onboarding/facility') currentStep = 2;

  const [role, setRole] = useState('clinical');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    npi: '',
    department: 'dept-ed',
    facility: 'indraprastha-delhi',
    password: '',
    terms: false,
    license: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setServerError('');
  };

  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return 0;
    let score = 1;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    return Math.min(4, score);
  };

  const pwdStrength = calculatePasswordStrength(formData.password);

  const validateStep1 = () => {
    const errs = {};
    if (!formData.firstName.trim()) errs.firstName = 'First name is required.';
    if (!formData.lastName.trim()) errs.lastName = 'Last name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (role !== 'patient' && !formData.npi.trim()) {
      errs.npi = 'NMC Registration / Staff ID is required for staff.';
    }
    if (!formData.password || formData.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (!formData.terms) {
      errs.terms = 'You must accept the HIPAA / DISHA confidentiality policy.';
    }
    if (role === 'clinical' && !formData.license) {
      errs.license = 'Medical registration verification authorization is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs = {};
    if (!formData.department) errs.department = 'Please select a clinical department.';
    if (!formData.facility) errs.facility = 'Please select your hospital facility.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = async () => {
    setServerError('');
    if (currentStep === 0) {
      navigate('/onboarding/verify');
      return;
    }
    if (currentStep === 1) {
      if (!validateStep1()) return;
      navigate('/onboarding/facility');
      return;
    }

    if (!validateStep2()) return;
    setIsLoading(true);
    try {
      const result = await registerUser({ ...formData, role });
      navigate(result?.user?.role === 'Patient' ? '/portal' : '/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please verify your details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setServerError('');
    if (currentStep === 1) navigate('/onboarding');
    else if (currentStep === 2) navigate('/onboarding/verify');
  };

  return (
    <AuthLayout mode="onboarding">
      <div className="w-full max-w-xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Hospital Account Registration
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Complete the 3-step onboarding workflow to access PulseFlow.
          </p>
        </div>

        <Stepper steps={STEPS} currentStep={currentStep} />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-surface mt-8">
          {serverError && (
            <Alert type="error" className="mb-4">
              {serverError}
            </Alert>
          )}

          {/* Step 0: Role Selection */}
          {currentStep === 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  1. Choose your hospital access profile
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Permissions and views are assigned based on your role.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <RoleCard
                  icon={Stethoscope}
                  title="Clinical Staff"
                  description="Physicians, triage nurses & specialists."
                  selected={role === 'clinical'}
                  onClick={() => setRole('clinical')}
                />
                <RoleCard
                  icon={Building}
                  title="Reception & Ops"
                  description="Front desk, token dispatch & bay ops."
                  selected={role === 'ops'}
                  onClick={() => setRole('ops')}
                />
                <RoleCard
                  icon={User}
                  title="Patient"
                  description="Self check-in & queue tracking."
                  selected={role === 'patient'}
                  onClick={() => setRole('patient')}
                />
              </div>
            </div>
          )}

          {/* Step 1: Identity & Credentials */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  2. Identity &amp; Credential Verification
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  All fields marked * are required to issue a verified JWT session.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="First Name *"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  error={fieldErrors.firstName}
                  placeholder="Dr. Aisha"
                />
                <Input
                  label="Last Name *"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  error={fieldErrors.lastName}
                  placeholder="Kapoor"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Email Address *"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  error={fieldErrors.email}
                  placeholder="aisha.kapoor@hospital.in"
                />
                <Input
                  label={role === 'patient' ? 'ABHA Health ID (Optional)' : 'NMC / Staff Badge ID *'}
                  name="npi"
                  value={formData.npi}
                  onChange={handleChange}
                  error={fieldErrors.npi}
                  placeholder={role === 'patient' ? '14-digit ABHA ID' : 'NMC-482910'}
                  tabular
                />
              </div>

              <div>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  label="Create Password *"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={fieldErrors.password}
                  placeholder="Minimum 8 characters"
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
                <div className="flex items-center justify-between mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`w-8 h-1.5 rounded-full transition-colors ${
                          pwdStrength >= i
                            ? pwdStrength <= 1
                              ? 'bg-red-500'
                              : pwdStrength === 2
                              ? 'bg-orange-500'
                              : pwdStrength === 3
                              ? 'bg-amber-500'
                              : 'bg-green-500'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {pwdStrength === 4 ? 'Strong password' : '8+ chars, uppercase & number'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    name="terms"
                    checked={formData.terms}
                    onChange={handleChange}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    I agree to the <strong>HIPAA &amp; ABDM confidentiality policy</strong> and audit logging.
                  </span>
                </label>
                {fieldErrors.terms && (
                  <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.terms}</p>
                )}

                {role === 'clinical' && (
                  <>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        name="license"
                        checked={formData.license}
                        onChange={handleChange}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        I authorize verification of my NMC / State Medical Council registration.
                      </span>
                    </label>
                    {fieldErrors.license && (
                      <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.license}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Facility & Department */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  3. Facility &amp; Clinical Unit
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Link your account to a hospital site and primary emergency unit.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Hospital Facility *"
                  name="facility"
                  value={formData.facility}
                  onChange={handleChange}
                  error={fieldErrors.facility}
                  options={[
                    { value: 'indraprastha-delhi', label: 'Indraprastha Care Hospital — New Delhi' },
                    { value: 'apollo-gurugram', label: 'MedCity Emergency — Gurugram' },
                    { value: 'fortis-mumbai', label: 'Fortis Trauma Centre — Mumbai' },
                    { value: 'kims-bengaluru', label: 'KIMS Multi-Specialty — Bengaluru' },
                  ]}
                />
                <Select
                  label="Primary Unit / Department *"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  error={fieldErrors.department}
                  options={[
                    { value: 'dept-ed', label: 'Emergency & Casualty (ED)' },
                    { value: 'dept-uc', label: 'Urgent Care / Fast-Track OPD' },
                    { value: 'dept-ped', label: 'Pediatric Emergency Wing' },
                    { value: 'dept-trauma', label: 'Trauma & Critical Resus' },
                  ]}
                />
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            {currentStep === 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Already registered?{' '}
                <Link to="/login" className="text-teal-600 dark:text-teal-400 hover:underline font-semibold">
                  Sign in
                </Link>
              </span>
            ) : (
              <Button variant="outline" onClick={handleBack} disabled={isLoading}>
                Back
              </Button>
            )}

            <Button onClick={handleNext} isLoading={isLoading}>
              {currentStep < 2 ? 'Continue' : 'Complete Registration'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
