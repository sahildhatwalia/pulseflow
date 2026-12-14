import React, { useMemo } from 'react';
import { DoorOpen, Clock, ShieldCheck, Volume2, PhoneCall, Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { LanguageControl } from '../LanguageControl.jsx';

export function WaitingDisplayView({
  patients = [],
  departments = [],
  selectedDepartmentId = 'all',
  publicMode = false,
}) {
  const { t, elderMode, speakText } = useLanguage();

  const scopedPatients = useMemo(() => {
    return patients.filter((p) => {
      if (selectedDepartmentId && selectedDepartmentId !== 'all' && p.departmentId !== selectedDepartmentId) {
        return false;
      }
      return p.status !== 'discharged';
    });
  }, [patients, selectedDepartmentId]);

  // Strict PHI-free projection
  const nowServing = useMemo(() => {
    return scopedPatients
      .filter((p) => p.status === 'in_treatment' || Boolean(p.assignedRoomName))
      .map((p) => ({
        id: p.id,
        displayToken: p.displayToken,
        assignedRoomName: p.assignedRoomName || 'Exam Bay',
      }));
  }, [scopedPatients]);

  const waitingBoard = useMemo(() => {
    return scopedPatients
      .filter((p) => ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status))
      .sort((a, b) => (b.calculatedPriorityScore || 0) - (a.calculatedPriorityScore || 0))
      .map((p, index) => ({
        id: p.id,
        rank: index + 1,
        displayToken: p.displayToken,
        status: p.status,
        estimatedWaitMinutes: p.estimatedWaitMinutes ?? 15,
      }));
  }, [scopedPatients]);

  const activeDept = departments.find((d) => d.id === selectedDepartmentId) || departments[0];

  const announcementSummary = useMemo(() => {
    const nextToken = waitingBoard[0]?.displayToken;
    const nextWait = waitingBoard[0]?.estimatedWaitMinutes;
    if (!nextToken) return `${t.hospitalName}. ${t.waitingQueue}: 0.`;
    return `${t.hospitalName}. ${waitingBoard.length} waiting. Next token ${nextToken}, estimated wait ${nextWait} ${t.minutes}.`;
  }, [waitingBoard, t]);

  return (
    <div className="space-y-6">
      {/* High-Contrast Header */}
      <div className="bg-slate-900 dark:bg-slate-900 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{t.hospitalName}</span>
            <span>·</span>
            <span>{activeDept?.name || 'All Emergency Units'}</span>
          </div>
          <h1 className={`${elderMode ? 'text-3xl' : 'text-2xl'} font-extrabold tracking-tight mt-1`}>
            {t.publicLobbyTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">{t.publicLobbySubtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <LanguageControl
            showElderToggle
            showSpeak
            speakMessage={announcementSummary}
          />
        </div>
      </div>

      {/* Senior Citizen Assistance + 108/112 Callout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
          <Users className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-amber-950 dark:text-amber-200">{t.seniorAssistance}</div>
            <p className="text-xs text-amber-900 dark:text-amber-300 mt-0.5">{t.seniorAssistanceDesc}</p>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-red-700 dark:text-red-300 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-red-950 dark:text-red-200">{t.emergencyWarningTitle}</div>
            <p className="text-xs text-red-900 dark:text-red-300 mt-0.5">{t.emergencyWarningDesc}</p>
          </div>
        </div>
      </div>

      {/* Now Calling Banner */}
      {nowServing.length > 0 && (
        <div className="bg-teal-900 text-white rounded-2xl p-5 border border-teal-700 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-200 flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> {t.nowServing}
            </h2>
            <button
              type="button"
              onClick={() =>
                speakText(
                  nowServing
                    .slice(0, 3)
                    .map((s) => `${s.displayToken} please proceed to ${s.assignedRoomName}`)
                    .join('. ')
                )
              }
              className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
            >
              {t.readAloud}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {nowServing.map((item) => (
              <div
                key={item.id}
                className="bg-slate-950/60 border border-teal-600/60 rounded-xl p-4 flex items-center justify-between"
              >
                <span className={`${elderMode ? 'text-3xl' : 'text-2xl'} font-black font-mono tracking-wider text-white`}>
                  {item.displayToken}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-300">
                  <DoorOpen className="w-4 h-4" />
                  {item.assignedRoomName}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* High-Contrast Token Queue Table */}
      <div className="bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-surface">
        <div className="px-6 py-4 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {t.waitingQueue} ({waitingBoard.length})
            </h2>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-500">AUTO-SYNC LIVE</span>
        </div>

        {waitingBoard.length === 0 ? (
          <div className="p-12 text-center text-sm font-semibold text-slate-500">
            No tokens currently waiting.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            <div className="grid grid-cols-12 px-6 py-3 bg-slate-50 dark:bg-slate-950/60 text-xs font-bold uppercase tracking-wider text-slate-500">
              <div className="col-span-2">#</div>
              <div className="col-span-4">{t.tokenCol}</div>
              <div className="col-span-4">{t.stageCol}</div>
              <div className="col-span-2 text-right">{t.waitCol}</div>
            </div>
            {waitingBoard.map((row) => (
              <div
                key={row.id}
                className={`grid grid-cols-12 px-6 py-4 items-center ${
                  row.rank === 1 ? 'bg-teal-50 dark:bg-teal-950/30 border-l-4 border-teal-600' : ''
                }`}
              >
                <div className="col-span-2 font-mono font-black text-base text-slate-700 dark:text-slate-300">
                  #{row.rank}
                </div>
                <div className={`col-span-4 font-mono font-black text-slate-950 dark:text-white ${elderMode ? 'text-2xl' : 'text-xl'}`}>
                  {row.displayToken}
                </div>
                <div className="col-span-4">
                  <span className="inline-flex px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold">
                    {t.statusLabels?.[row.status] || row.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className={`col-span-2 text-right font-mono font-black text-teal-700 dark:text-teal-300 ${elderMode ? 'text-2xl' : 'text-xl'}`}>
                  ~{row.estimatedWaitMinutes} {t.minutes}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Zero-PHI Footer Notice */}
      {!publicMode && (
        <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 px-1">
          <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
          <span>Strict Zero-PHI Mode: Public display exposes anonymized Token IDs, Care Stages, and Predicted Waits only.</span>
        </div>
      )}
    </div>
  );
}

