import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutGrid,
  Table as TableIcon,
  Eye,
  EyeOff,
  DoorOpen,
  Zap,
  AlertTriangle,
  Clock,
  Search,
  CheckCircle2,
  Stethoscope,
} from 'lucide-react';
import {
  Card,
  Button,
  EsiBadge,
  StatusBadge,
  ESI_META,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Modal,
  EmptyState,
  SkeletonTable,
  useToast,
} from '../ui/index.js';
import { PriorityOverrideModal } from './PriorityOverrideModal.jsx';

function maskFullName(name = '') {
  if (!name) return 'A*** P***';
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0] + '*'.repeat(Math.max(2, p.length - 1)))
    .join(' ');
}

function getElapsedMinutes(arrivalTime, nowTs) {
  if (!arrivalTime) return 0;
  const ms = new Date(arrivalTime).getTime();
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor((nowTs - ms) / 60000));
}

function formatTimer(minutes) {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m` : `${mins}m`;
}

export function LiveQueueView({
  patients = [],
  departments = [],
  providers = [],
  rooms = [],
  selectedDepartmentId = 'all',
  globalSearch = '',
  user,
  loading = false,
  onStatusUpdate,
  onPriorityOverride,
  onRevealPhi,
}) {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState('table');
  const [filterEsi, setFilterEsi] = useState('all');
  const [filterStatus, setFilterStatus] = useState('active');
  const [localSearch, setLocalSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [revealedPhiMap, setRevealedPhiMap] = useState({});
  const [assigningPatient, setAssigningPatient] = useState(null);
  const [overridePatient, setOverridePatient] = useState(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Tick live wait timers every 30s
  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Debounced search
  useEffect(() => {
    const query = (localSearch || globalSearch).trim();
    const t = setTimeout(() => setDebouncedSearch(query.toLowerCase()), 180);
    return () => clearTimeout(t);
  }, [localSearch, globalSearch]);

  const roleLower = (user?.role || '').toLowerCase();
  const canOverride =
    roleLower.includes('admin') || roleLower.includes('supervisor') || roleLower.includes('nurse');

  const filteredQueue = useMemo(() => {
    return patients
      .filter((p) => {
        if (selectedDepartmentId !== 'all' && p.departmentId !== selectedDepartmentId) return false;
        if (filterStatus === 'active' && p.status === 'discharged') return false;
        if (filterStatus === 'waiting' && !['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status)) {
          return false;
        }
        if (filterStatus === 'in_treatment' && p.status !== 'in_treatment') return false;
        if (filterStatus === 'discharged' && p.status !== 'discharged') return false;
        if (filterEsi !== 'all' && Number(p.esiLevel) !== Number(filterEsi)) return false;

        if (debouncedSearch) {
          const hay = [
            p.displayToken,
            p.chiefComplaint,
            p.assignedRoomName,
            p.phi?.legalFullName,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(debouncedSearch)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'discharged' && b.status !== 'discharged') return 1;
        if (b.status === 'discharged' && a.status !== 'discharged') return -1;
        // Primary sort: ESI acuity (1 -> 5), then longest arrival wait time
        if (Number(a.esiLevel) !== Number(b.esiLevel)) {
          return Number(a.esiLevel) - Number(b.esiLevel);
        }
        return new Date(a.arrivalTime || 0).getTime() - new Date(b.arrivalTime || 0).getTime();
      });
  }, [patients, selectedDepartmentId, filterStatus, filterEsi, debouncedSearch]);

  const handleToggleRevealPhi = async (patient) => {
    const currentlyShown = Boolean(revealedPhiMap[patient.id]);
    if (currentlyShown) {
      setRevealedPhiMap((prev) => ({ ...prev, [patient.id]: null }));
      return;
    }

    try {
      if (onRevealPhi) {
        const revealed = await onRevealPhi(patient.id);
        setRevealedPhiMap((prev) => ({ ...prev, [patient.id]: revealed || patient.phi || {} }));
      } else {
        setRevealedPhiMap((prev) => ({ ...prev, [patient.id]: patient.phi || {} }));
      }
      toast({
        type: 'info',
        title: `PHI Accessed — ${patient.displayToken}`,
        description: 'Identity reveal recorded in compliance audit log.',
      });
    } catch (err) {
      toast({ type: 'error', title: 'Unable to reveal PHI', description: err.message });
    }
  };

  const handleAssignBay = async (room) => {
    if (!assigningPatient) return;
    try {
      const deptProv = providers.find((pr) => pr.departmentId === assigningPatient.departmentId);
      await onStatusUpdate(assigningPatient.id, {
        status: 'in_treatment',
        assignedRoomId: room.id,
        assignedProviderId: deptProv?.id,
      });
      toast({
        type: 'success',
        title: `${assigningPatient.displayToken} placed in ${room.name}`,
      });
      setAssigningPatient(null);
    } catch (err) {
      toast({ type: 'error', title: 'Room assignment failed', description: err.message });
    }
  };

  const kanbanColumns = [
    { key: 'checked_in', title: 'Checked In / Arrival', statuses: ['checked_in'] },
    { key: 'triage', title: 'In Triage / Assessed', statuses: ['in_triage', 'triage_completed'] },
    { key: 'waiting_bay', title: 'Awaiting Exam Bay', statuses: ['waiting_for_bed'] },
    { key: 'treatment', title: 'With Doctor', statuses: ['in_treatment', 'ready_for_discharge'] },
  ];

  if (loading) {
    return <SkeletonTable rows={6} />;
  }

  return (
    <div className="space-y-5">
      {/* Header & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Live Emergency Queue
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sorted by clinical acuity (ESI 1 → 5) then arrival wait time. Wait threshold breaches are flagged automatically.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'table'
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              viewMode === 'kanban'
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Kanban
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">ESI:</span>
            {['all', '1', '2', '3', '4', '5'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterEsi(lvl)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterEsi === lvl
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lvl === 'all' ? 'All' : `ESI ${lvl}`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap flex-1 sm:flex-initial justify-end">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter token or symptom..."
                aria-label="Filter queue"
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              aria-label="Filter by patient status"
              className="h-8 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <option value="active">Active ({patients.filter((p) => p.status !== 'discharged').length})</option>
              <option value="waiting">Waiting Only</option>
              <option value="in_treatment">In Treatment</option>
              <option value="discharged">Discharged</option>
              <option value="all">All Records</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Queue View: Empty State */}
      {filteredQueue.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No patients match the active filters"
          description="Try clearing the search query or switching the ESI or status filters."
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setFilterEsi('all');
                setFilterStatus('active');
                setLocalSearch('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Token</TableHead>
                <TableHead>Patient (PHI Masked)</TableHead>
                <TableHead>Acuity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Chief Complaint</TableHead>
                <TableHead align="right">Live Wait</TableHead>
                <TableHead>Bay</TableHead>
                <TableHead align="right">Actions</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              <AnimatePresence initial={false}>
                {filteredQueue.map((p) => {
                  const elapsed = getElapsedMinutes(p.arrivalTime, nowTs);
                  const esiMeta = ESI_META[Number(p.esiLevel)] || ESI_META[3];
                  const isWaiting = ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status);
                  const exceedsThreshold = isWaiting && elapsed > esiMeta.targetMinutes;
                  const revealed = revealedPhiMap[p.id];
                  const maskedLabel = p.maskedName || maskFullName(p.phi?.legalFullName || 'Patient');

                  return (
                    <motion.tr
                      key={p.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={`border-l-4 ${esiMeta.borderLeft} hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors`}
                    >
                      <TableCell mono>
                        <div className="font-bold text-slate-900 dark:text-white">{p.displayToken}</div>
                        <div className="text-[10px] text-slate-400">
                          {departments.find((d) => d.id === p.departmentId)?.code || 'ED'}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-800 dark:text-slate-200 text-xs">
                            {revealed ? revealed.legalFullName || 'Registered Patient' : maskedLabel}
                          </span>
                          {p.isSeniorCitizen && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold">
                              60+
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleRevealPhi(p)}
                            aria-label={revealed ? `Mask PHI for ${p.displayToken}` : `Reveal PHI for ${p.displayToken}`}
                            className="p-1 rounded text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
                            title={revealed ? 'Hide PHI' : 'Reveal PHI (Logged to Audit Trail)'}
                          >
                            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        {revealed && (
                          <div className="text-[10px] font-mono text-teal-700 dark:text-teal-300 mt-0.5">
                            DOB: {revealed.dateOfBirth || '—'} · {revealed.mrn || '—'}
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <EsiBadge level={p.esiLevel} showLabel={false} />
                        {p.isPriorityOverridden && (
                          <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-0.5">
                            <Zap className="w-2.5 h-2.5" /> Override
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <StatusBadge status={p.status} />
                      </TableCell>

                      <TableCell className="max-w-xs">
                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                          {p.chiefComplaint}
                        </p>
                      </TableCell>

                      <TableCell align="right" mono>
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {p.status === 'in_treatment' ? 'In Care' : formatTimer(elapsed)}
                          </span>
                          {isWaiting && (
                            <span className="text-[10px] text-slate-500">
                              Est ~{p.estimatedWaitMinutes ?? 0}m
                            </span>
                          )}
                          {exceedsThreshold && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300 text-[10px] font-bold"
                              title={`Exceeded ESI ${p.esiLevel} target of ${esiMeta.targetMinutes}m`}
                            >
                              <AlertTriangle className="w-2.5 h-2.5" /> SLA +{elapsed - esiMeta.targetMinutes}m
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {p.assignedRoomName ? (
                          <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 flex items-center gap-1 whitespace-nowrap">
                            <DoorOpen className="w-3.5 h-3.5" /> {p.assignedRoomName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <div className="inline-flex items-center gap-1.5">
                          {p.status === 'checked_in' && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => onStatusUpdate(p.id, { status: 'in_triage' })}
                            >
                              Triage
                            </Button>
                          )}
                          {['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status) && (
                            <Button size="xs" onClick={() => setAssigningPatient(p)}>
                              <DoorOpen className="w-3 h-3" /> Bay
                            </Button>
                          )}
                          {p.status === 'in_treatment' && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => onStatusUpdate(p.id, { status: 'discharged' })}
                            >
                              Discharge
                            </Button>
                          )}
                          {canOverride && p.status !== 'discharged' && (
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => setOverridePatient(p)}
                              aria-label={`Priority override for ${p.displayToken}`}
                              title="Priority Override"
                            >
                              <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </TableBody>
          </Table>
        </Card>
      ) : (
        /* Kanban Hybrid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {kanbanColumns.map((col) => {
            const colPatients = filteredQueue.filter((p) => col.statuses.includes(p.status));
            return (
              <div
                key={col.key}
                className="bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{col.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {colPatients.length}
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-0.5">
                  {colPatients.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                      Empty stage
                    </div>
                  ) : (
                    colPatients.map((p) => {
                      const elapsed = getElapsedMinutes(p.arrivalTime, nowTs);
                      const esiMeta = ESI_META[Number(p.esiLevel)] || ESI_META[3];
                      const exceedsThreshold =
                        col.key !== 'treatment' && elapsed > esiMeta.targetMinutes;
                      return (
                        <motion.div
                          key={p.id}
                          layout
                          className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 ${esiMeta.borderLeft} rounded-xl p-3 space-y-2 shadow-surface`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                              {p.displayToken}
                            </span>
                            <EsiBadge level={p.esiLevel} showLabel={false} />
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {p.chiefComplaint}
                          </p>
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                            <span>Wait: {formatTimer(elapsed)}</span>
                            {exceedsThreshold && (
                              <span className="text-red-600 dark:text-red-400 font-bold">
                                OVER TARGET
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                            {col.key !== 'treatment' ? (
                              <Button size="xs" className="flex-1" onClick={() => setAssigningPatient(p)}>
                                <DoorOpen className="w-3 h-3" /> Assign Bay
                              </Button>
                            ) : (
                              <Button
                                size="xs"
                                variant="outline"
                                className="flex-1"
                                onClick={() => onStatusUpdate(p.id, { status: 'discharged' })}
                              >
                                <Stethoscope className="w-3 h-3" /> Discharge
                              </Button>
                            )}
                            {canOverride && (
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setOverridePatient(p)}
                                aria-label="Override priority"
                              >
                                <Zap className="w-3.5 h-3.5 text-amber-500" />
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Room Assignment Modal */}
      <Modal
        open={Boolean(assigningPatient)}
        onClose={() => setAssigningPatient(null)}
        title={assigningPatient ? `Assign Exam Bay — ${assigningPatient.displayToken}` : 'Assign Exam Bay'}
        description="Select an available examination bay in this unit. The patient will be called immediately."
      >
        {assigningPatient && (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {rooms
              .filter((r) => r.departmentId === assigningPatient.departmentId)
              .map((room) => {
                const isAvailable = room.status === 'vacant' || room.status === 'available';
                return (
                  <button
                    key={room.id}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleAssignBay(room)}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                      isAvailable
                        ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 cursor-pointer'
                        : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{room.name}</div>
                      <div className="text-xs text-slate-500">{room.type}</div>
                    </div>
                    <StatusBadge status={room.status} />
                  </button>
                );
              })}
          </div>
        )}
      </Modal>

      {/* Priority Override Modal */}
      <PriorityOverrideModal
        key={overridePatient?.id || 'closed'}
        open={Boolean(overridePatient)}
        patient={overridePatient}
        onClose={() => setOverridePatient(null)}
        onSubmit={onPriorityOverride}
      />
    </div>
  );
}

