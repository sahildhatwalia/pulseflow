import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Clock,
  Users,
  MapPin,
  PhoneCall,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  Building2,
  CalendarClock,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import {
  Button,
  Input,
  Card,
  LevelPill,
  Meter,
  StatBox,
  Chip,
  Alert,
  Skeleton,
} from '../components/ui/index.js';
import { publicTrackTicket, publicGetSampleTokens } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  addMinutesFormatted,
  recommendedArrivalFormatted,
  formatTimeIn,
  getWaitLevel,
} from '../utils/formatters.js';

const TOKEN_REGEX = /^[A-Z]{2,5}-?\d{2,6}$/;

export default function PublicHome() {
  const { copy } = useLanguage();
  const [tokenInput, setTokenInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [samples, setSamples] = useState([
    { token: 'OPD-130' },
    { token: 'PT-5120' },
    { token: 'PT-3341' },
    { token: 'PT-8941' },
  ]);

  useEffect(() => {
    let cancelled = false;
    publicGetSampleTokens()
      .then((list) => {
        if (!cancelled && Array.isArray(list) && list.length > 0) {
          setSamples(list);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const performLookup = useCallback(async (rawValue) => {
    const cleaned = String(rawValue || '').trim().toUpperCase();
    setValidationError('');
    setApiError('');

    if (!cleaned) {
      setValidationError(copy.home.invalidFormatError);
      setResult(null);
      return;
    }

    if (!TOKEN_REGEX.test(cleaned)) {
      setValidationError(copy.home.invalidFormatError);
      setResult(null);
      return;
    }

    setLoading(true);
    try {
      const data = await publicTrackTicket(cleaned);
      setResult(data);
    } catch (err) {
      setResult(null);
      setApiError(err.message || copy.home.notFoundError);
    } finally {
      setLoading(false);
    }
  }, [copy]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performLookup(tokenInput);
  };

  const handleSampleClick = (sampleToken) => {
    setTokenInput(sampleToken);
    performLookup(sampleToken);
  };

  const waitLevel = result ? getWaitLevel(result.estimatedWaitMinutes) : 'low';
  const totalInDept = Math.max(1, Number(result?.totalWaitingInDepartment || 1));
  const aheadCount = Math.max(0, Number(result?.patientsAhead || 0));
  const progressValue = Math.max(1, totalInDept - aheadCount);

  return (
    <PublicLayout>
      {/* Soft-teal Hero */}
      <section className="bg-soft border-b border-line">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-pill bg-surface border border-line px-3.5 py-1 text-[14px] font-bold text-primary">
              <span className="w-2.5 h-2.5 rounded-full bg-low animate-live-dot" aria-hidden="true" />
              <span>{copy.home.heroBadge}</span>
            </span>
            <h1 className="text-[28px] sm:text-[36px] font-bold text-ink leading-tight tracking-tight">
              {copy.home.heroTitle}
            </h1>
            <p className="text-[17px] text-muted leading-relaxed">
              {copy.home.heroSubtitle}
            </p>
          </div>

          {/* Main Token Lookup Card */}
          <Card padding="p-5 sm:p-6">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <Input
                    id="token-lookup-input"
                    label={copy.home.inputLabel}
                    placeholder={copy.home.inputPlaceholder}
                    value={tokenInput}
                    onChange={(e) => {
                      setTokenInput(e.target.value.toUpperCase());
                      if (validationError) setValidationError('');
                      if (apiError) setApiError('');
                    }}
                    error={validationError}
                    leftIcon={Search}
                    className="font-mono font-bold tracking-wider uppercase"
                    autoComplete="off"
                  />
                </div>
                <Button type="submit" size="lg" loading={loading} className="sm:self-end shrink-0">
                  <span>{loading ? copy.home.checkingButton : copy.home.checkButton}</span>
                </Button>
              </div>

              {/* Sample Token Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[14px] font-bold text-muted mr-1">
                  {copy.home.sampleLabel}
                </span>
                {samples.map((s) => (
                  <Chip
                    key={s.token}
                    active={result?.displayToken === s.token}
                    onClick={() => handleSampleClick(s.token)}
                  >
                    <span className="font-mono">{s.token}</span>
                  </Chip>
                ))}
              </div>
            </form>
          </Card>
        </div>
      </section>

      {/* Lookup Results Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-live="polite">
        {loading && (
          <Card>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-7 w-28 rounded-pill" />
              </div>
              <Skeleton className="h-3 w-full rounded-pill" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
          </Card>
        )}

        {!loading && apiError && (
          <Alert type="error" title="Token not found">
            <div className="space-y-2">
              <p>{apiError}</p>
              <p className="text-[14px] text-muted">
                Check the printed slip from Registration Desk 1 or call{' '}
                <strong className="text-ink">+91 11 4055 2200</strong>.
              </p>
            </div>
          </Alert>
        )}

        {!loading && result && (
          <Card padding="p-6" className="space-y-6">
            {/* Result Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-bold text-muted uppercase tracking-wide">
                    Token
                  </span>
                  <span className="font-mono text-[26px] font-bold text-ink tabular-nums">
                    {result.displayToken}
                  </span>
                  {result.isSeniorCitizen && (
                    <Chip className="border-primary/40 bg-soft text-primary">
                      Senior Citizen Priority
                    </Chip>
                  )}
                </div>
                <div className="text-[16px] font-bold text-primary">
                  {result.departmentName}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[14px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                    <span>{result.room}</span>
                  </span>
                  <span>
                    {copy.home.nowServingLabel}:{' '}
                    <strong className="font-mono text-ink">{result.nowServing}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                <LevelPill
                  level={waitLevel}
                  label={copy.home.crowdLevels[waitLevel]}
                />
                {!result.alreadyCalled && result.status !== 'discharged' && (
                  <div className="text-[28px] font-bold text-ink tabular-nums leading-none">
                    {result.estimatedWaitMinutes} min wait
                  </div>
                )}
              </div>
            </div>

            {/* Already Called or Discharged Notice */}
            {result.alreadyCalled ? (
              <Alert type="success" title={copy.home.alreadyCalledTitle}>
                <div className="space-y-2">
                  <p>{copy.home.alreadyCalledBody}</p>
                  <div className="inline-flex items-center gap-2 font-bold text-ink bg-surface border border-line rounded-control px-3 py-2 mt-1">
                    <CheckCircle2 className="w-4 h-4 text-low shrink-0" aria-hidden="true" />
                    <span>Assigned Location: {result.room}</span>
                  </div>
                </div>
              </Alert>
            ) : result.status === 'discharged' ? (
              <Alert type="info" title={copy.home.dischargedTitle}>
                {copy.home.dischargedBody}
              </Alert>
            ) : (
              <>
                {/* Queue Progress Meter */}
                <Meter
                  value={progressValue}
                  max={totalInDept}
                  tone={waitLevel}
                  label="Queue position progress"
                  valueLabel={`${aheadCount} ahead of you`}
                />

                {/* Three Stat Boxes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatBox
                    label={copy.home.patientsAheadLabel}
                    value={aheadCount}
                    hint={`${totalInDept} waiting in department`}
                    icon={Users}
                  />
                  <StatBox
                    label={copy.home.expectedTurnLabel}
                    value={addMinutesFormatted(result.estimatedWaitMinutes)}
                    hint={`Checked in ${formatTimeIn(result.arrivalTime)}`}
                    icon={Clock}
                  />
                  <StatBox
                    label={copy.home.reachByLabel}
                    value={recommendedArrivalFormatted(result.estimatedWaitMinutes)}
                    hint={copy.home.roomLabel + ': ' + result.room}
                    icon={MapPin}
                  />
                </div>
              </>
            )}

            <div className="pt-2 flex items-center gap-2 text-[14px] text-muted">
              <HelpCircle className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{copy.home.helpDeskNote}</span>
            </div>
          </Card>
        )}

        {/* Helpful Next Actions + Emergency Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-control bg-soft text-primary flex items-center justify-center shrink-0 border border-line">
                <Building2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-ink">Compare all departments</h2>
                <p className="text-[15px] text-muted mt-0.5">
                  See live waiting counts and currently serving tokens across OPD, Emergency, Pediatrics, and Trauma.
                </p>
              </div>
            </div>
            <div>
              <Link to="/departments">
                <Button variant="secondary" size="sm">
                  <span>View department waits</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-control bg-soft text-primary flex items-center justify-center shrink-0 border border-line">
                <CalendarClock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[18px] font-bold text-ink">Planning a walk-in visit?</h2>
                <p className="text-[15px] text-muted mt-0.5">
                  Check hourly predictions to pick the quietest time of day before traveling to the hospital.
                </p>
              </div>
            </div>
            <div>
              <Link to="/plan-visit">
                <Button variant="secondary" size="sm">
                  <span>Plan your visit</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <Alert type="warning" title="Chest pain, severe breathlessness, or injury?">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Do not wait for an OPD token. Come directly to Ground Floor Casualty Gate 1 or dial emergency ambulance <strong>108 / 112</strong>.
            </span>
            <a
              href="tel:108"
              className="inline-flex items-center gap-1.5 font-bold text-high hover:underline shrink-0"
            >
              <PhoneCall className="w-4 h-4" aria-hidden="true" /> Call 108
            </a>
          </div>
        </Alert>
      </section>
    </PublicLayout>
  );
}
