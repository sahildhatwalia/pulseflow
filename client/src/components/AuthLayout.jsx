import { ShieldCheck, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from './ui/index.js';
import { LanguageControl } from './LanguageControl.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

function PulseHeartLogo() {
  return (
    <div className="w-10 h-10 rounded-control bg-[#f6dfd2] dark:bg-soft border border-[#e6c2af] dark:border-line flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 24 24"
        className="w-6 h-6 text-[#17313a] dark:text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        <path d="M5 12h3.5l1.5-3 2.5 6 1.5-3H19" />
      </svg>
    </div>
  );
}

export function AuthLayout({ children, mode = 'login' }) {
  const { copy } = useLanguage();

  return (
    <div className="min-h-screen bg-[#f8f9f5] dark:bg-bg text-ink font-sans flex flex-col">
      {/* Full-Width Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-surface border-b border-line px-4 sm:px-6 min-h-[68px] py-2 flex items-center justify-between gap-3 flex-wrap">
        <Link to="/" className="flex items-center gap-3 min-w-0">
          <PulseHeartLogo />
          <div className="min-w-0">
            <div className="text-[18px] font-bold text-ink leading-tight truncate">
              {copy.brand.name}
            </div>
            <div className="text-[13px] text-muted leading-tight truncate">
              {copy.brand.hospital} · {copy.brand.city}
            </div>
          </div>
        </Link>

        <div className="hidden xl:block text-[14px] text-muted font-medium">
          Authorized Hospital Staff &amp; Patient Portal Access
        </div>

        <nav className="flex items-center gap-2 sm:gap-2.5 flex-wrap" aria-label="Entry navigation">
          <LanguageControl showElderToggle={false} compact />
          <Link
            to="/check-token"
            className="px-2.5 sm:px-3 py-1.5 rounded-control text-[14px] font-bold text-ink hover:bg-soft transition-colors"
          >
            {copy.nav.checkToken}
          </Link>
          <Link
            to="/onboarding"
            className={`px-2.5 sm:px-3 py-1.5 rounded-control text-[14px] font-bold transition-colors ${
              mode === 'onboarding' ? 'bg-[#d96f40] text-white' : 'text-ink hover:bg-soft'
            }`}
          >
            {copy.nav.register || 'Register'}
          </Link>
          <Link
            to="/login"
            className={`px-3.5 py-1.5 rounded-control text-[14px] font-bold transition-colors ${
              mode === 'login'
                ? 'bg-[#d96f40] hover:bg-[#c55f32] text-white'
                : 'text-ink hover:bg-soft'
            }`}
          >
            {copy.nav.signIn || 'Sign In'}
          </Link>
          <ThemeToggle variant="pill" />
        </nav>
      </header>

      {/* Split Entry Body */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Framed Soft-Mint Information Panel */}
        <aside className="hidden lg:flex lg:w-[40%] xl:w-[37%] p-5 xl:p-6 shrink-0">
          <div className="w-full rounded-[20px] bg-[#e2f0eb] dark:bg-soft border border-line p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-pill bg-surface border border-line text-ink text-[13px] font-bold">
                <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
                {copy.brand.accreditation}
              </span>

              <div className="rounded-card overflow-hidden border border-line/70 bg-[#e2f0eb]">
                <img
                  src="/hospital-welcome.jpg"
                  alt="Indian hospital nurse and doctor welcoming a senior patient"
                  className="w-full h-44 xl:h-48 object-cover object-center"
                />
              </div>

              <div className="space-y-2 pt-1">
                <h1 className="text-[28px] font-bold leading-tight text-ink tracking-tight">
                  {copy.auth.heroTitle || 'Calm, reliable queue & triage coordination'}
                </h1>
                <p className="text-[15px] text-muted leading-relaxed">
                  {copy.auth.heroDesc ||
                    'Manage patient flow across OPD, Casualty, Pediatrics, and Trauma with clear priority levels, masked patient records, and real-time lobby sync.'}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 rounded-card bg-surface border border-line">
                <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-[15px] font-bold text-ink">
                    {copy.auth.feature1Title || 'Live Wait-Time Prediction'}
                  </div>
                  <div className="text-[14px] text-muted mt-0.5 leading-snug">
                    {copy.auth.feature1Desc ||
                      'Updates waiting patients automatically as bays open and doctors rotate.'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-card bg-surface border border-line">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-[15px] font-bold text-ink">
                    {copy.auth.feature2Title || 'Privacy-First Staff Workspace'}
                  </div>
                  <div className="text-[14px] text-muted mt-0.5 leading-snug">
                    {copy.auth.feature2Desc ||
                      'Patient identities stay masked in queue views until authorized staff audit-log a reveal.'}
                  </div>
                </div>
              </div>

              <Link
                to="/check-token"
                className="flex items-center justify-between p-4 rounded-card bg-surface border border-line hover:border-primary transition-colors group"
              >
                <div>
                  <div className="text-[15px] font-bold text-ink">
                    {copy.auth.publicCtaTitle || 'Public Token Checker & Waits'}
                  </div>
                  <div className="text-[13px] text-muted mt-0.5">
                    {copy.auth.publicCtaDesc || 'View live queue status and check token progress.'}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Right Entry Form Area */}
        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
