import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Search,
  Clock,
  ArrowRight,
  MapPin,
  Heart,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  UserCheck,
  CheckCircle2,
  DoorOpen,
  Stethoscope,
  PhoneCall,
  Sun,
  Moon,
  Users,
  Volume2,
} from 'lucide-react';
import { publicTrackTicket, publicGetWaitTimes } from '../services/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LanguageControl } from '../components/LanguageControl.jsx';

const STATUS_COLOR = {
  in_treatment:
    'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300 border-green-300 dark:border-green-800',
  in_triage:
    'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  triage_completed:
    'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  discharged:
    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700',
  ready_for_discharge:
    'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
};

const DEFAULT_STATUS_COLOR =
  'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800';

const CARE_STEPS = [
  { key: 'checked_in', label: 'Registered' },
  { key: 'in_triage', label: 'Triage' },
  { key: 'waiting_for_bed', label: 'Bay Ready' },
  { key: 'in_treatment', label: 'Doctor' },
  { key: 'discharged', label: 'Discharge' },
];

const STATUS_STEP_INDEX = {
  checked_in: 0,
  in_triage: 1,
  triage_completed: 1,
  waiting_for_bed: 2,
  in_treatment: 3,
  ready_for_discharge: 3,
  discharged: 4,
};

function getSurgeBadge(surgeStatus) {
  if (surgeStatus === 'high' || surgeStatus === 'critical') {
    return { label: 'Critical Load', cls: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300' };
  }
  if (surgeStatus === 'moderate' || surgeStatus === 'elevated') {
    return { label: 'Moderate', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300' };
  }
  return { label: 'Open / Normal', cls: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300' };
}

export default function PatientAccess() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { t, elderMode, speakText } = useLanguage();

  const [ticketInput, setTicketInput] = useState('');
  const [ticketData, setTicketData] = useState(null);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketError, setTicketError] = useState('');

  const [waitTimes, setWaitTimes] = useState([]);
  const [waitLoading, setWaitLoading] = useState(true);
  const [waitError, setWaitError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await publicGetWaitTimes();
        if (!cancelled) setWaitTimes(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setWaitError(err.message || 'Unable to load wait times.');
      } finally {
        if (!cancelled) setWaitLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const handleTrack = async (e) => {
    e?.preventDefault();
    const token = ticketInput.trim().toUpperCase();
    if (!token) return;
    setTicketLoading(true);
    setTicketError('');
    setTicketData(null);
    try {
      const data = await publicTrackTicket(token);
      setTicketData(data);
    } catch (err) {
      setTicketError(err.message || 'Token not found. Please verify at Reception Counter 1.');
    } finally {
      setTicketLoading(false);
    }
  };

  const currentStepIdx = ticketData ? (STATUS_STEP_INDEX[ticketData.status] ?? -1) : -1;

  const ticketReadout = ticketData
    ? `${ticketData.displayToken}. ${t.statusLabels?.[ticketData.status] || ticketData.status}. ${
        ticketData.assignedRoomName
          ? `Report to ${ticketData.assignedRoomName}.`
          : `${t.waitCol}: ${ticketData.estimatedWaitMinutes ?? 15} ${t.minutes}.`
      }`
    : '';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Hero */}
      <header className="relative overflow-hidden bg-slate-900 text-white border-b border-slate-800">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />

        {/* Utility Bar */}
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300 bg-teal-950/60 px-3 py-1 rounded-full border border-teal-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{t.hospitalName} · {t.accreditation}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <LanguageControl showElderToggle />
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 cursor-pointer"
              aria-label="Toggle Light or Dark mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer"
            >
              Staff &amp; Portal Login <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-10 text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-teal-600 shadow-sm">
            <Activity className="w-6 h-6 text-white stroke-[2.5]" />
          </div>
          <h1 className={`${elderMode ? 'text-4xl' : 'text-2xl sm:text-3xl'} font-extrabold tracking-tight`}>
            {t.publicLobbyTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            {t.publicLobbySubtitle}
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Senior Assistance + 108/112 Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
            <Users className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">{t.seniorAssistance}</h2>
              <p className="text-xs text-amber-900 dark:text-amber-300 mt-0.5">{t.seniorAssistanceDesc}</p>
            </div>
          </div>

          <div className="bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
            <PhoneCall className="w-5 h-5 text-red-700 dark:text-red-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-red-950 dark:text-red-200">{t.emergencyWarningTitle}</h2>
              <p className="text-xs text-red-900 dark:text-red-300 mt-0.5">{t.emergencyWarningDesc}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Track My Token Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-surface space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.trackTicketTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.trackTicketSubtitle}</p>
              </div>
            </div>

            <form onSubmit={handleTrack} className="flex gap-2">
              <input
                type="text"
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
                placeholder="PT-5120"
                aria-label={t.trackTicketTitle}
                className={`flex-1 min-w-0 px-4 py-3 ${elderMode ? 'text-xl' : 'text-base'} font-mono font-bold tracking-wider rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500`}
              />
              <button
                type="submit"
                disabled={ticketLoading || !ticketInput.trim()}
                className="px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {ticketLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>{t.trackBtn}</span>
              </button>
            </form>

            {ticketError && (
              <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{ticketError}</span>
              </div>
            )}

            {ticketData && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {t.tokenCol}
                    </span>
                    <div className={`${elderMode ? 'text-3xl' : 'text-2xl'} font-black font-mono text-slate-900 dark:text-white`}>
                      {ticketData.displayToken || ticketInput}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${STATUS_COLOR[ticketData.status] || DEFAULT_STATUS_COLOR}`}>
                      {t.statusLabels?.[ticketData.status] || ticketData.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakText(ticketReadout)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                      aria-label={t.readAloud}
                    >
                      <Volume2 className="w-3.5 h-3.5" /> {t.readAloud}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-teal-600" /> {t.waitCol}
                    </div>
                    <div className={`${elderMode ? 'text-3xl' : 'text-2xl'} font-black font-mono text-slate-900 dark:text-white mt-1`}>
                      ~{ticketData.estimatedWaitMinutes ?? 0}{' '}
                      <span className="text-xs font-sans font-normal text-slate-500">{t.minutes}</span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-green-600" /> Assigned Bay
                    </div>
                    <div className="text-base font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                      {ticketData.assignedRoomName || 'Waiting Area'}
                    </div>
                  </div>
                </div>

                {/* Care Stepper */}
                <div className="flex items-center pt-2">
                  {CARE_STEPS.map((step, i) => {
                    const isCompleted = i < currentStepIdx;
                    const isCurrent = i === currentStepIdx;
                    return (
                      <React.Fragment key={step.key}>
                        {i > 0 && (
                          <div className={`flex-1 h-1 ${isCompleted || isCurrent ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
                        )}
                        <div className="flex flex-col items-center gap-1">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                              isCompleted
                                ? 'bg-teal-600 border-teal-600 text-white'
                                : isCurrent
                                ? 'bg-teal-50 dark:bg-teal-950 border-teal-600 text-teal-700 dark:text-teal-300'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'
                            }`}
                          >
                            {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                          </div>
                          <span className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">{step.label}</span>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Department Wait Times */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-surface space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t.liveWaitTimes}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.liveWaitSubtitle}</p>
              </div>
            </div>

            {waitLoading ? (
              <div className="py-12 text-center text-xs text-slate-500">Loading live unit metrics...</div>
            ) : waitError ? (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{waitError}</div>
            ) : (
              <div className="space-y-3">
                {waitTimes.map((dept) => {
                  const surge = getSurgeBadge(dept.surgeStatus);
                  const openBeds = Math.max(0, (dept.totalBeds || 0) - (dept.occupiedBeds || 0));
                  return (
                    <div
                      key={dept.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                            {dept.code}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${surge.cls}`}>
                            {surge.label}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">
                          {dept.name}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <DoorOpen className="w-3.5 h-3.5" /> {openBeds}/{dept.totalBeds} bays open
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="w-3.5 h-3.5" /> {dept.activePhysicians} doctors
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`${elderMode ? 'text-4xl' : 'text-3xl'} font-black font-mono text-teal-700 dark:text-teal-300`}>
                          {dept.averageWaitMinutes ?? 0}
                        </div>
                        <div className="text-xs text-slate-500">{t.minutes}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Full Portal CTA + Privacy */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-600/20 text-teal-300 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">Need Self Check-In or Personal Portal?</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Sign in to access multi-language care steps, ABHA health linking, and priority queue position.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1.5"
          >
            Sign In / Register <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <footer className="text-center text-xs text-slate-500 pb-4 flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-green-600" />
          <span>© {new Date().getFullYear()} PulseFlow · {t.hospitalName} · Zero-PHI Public Display</span>
        </footer>
      </main>
    </div>
  );
}
