import React, { useState } from 'react';
import { 
  Stethoscope, 
  UserPlus, 
  DoorOpen, 
  Filter, 
  Eye, 
  EyeOff, 
  Bed, 
  X,
  Heart,
  Thermometer,
  Activity,
  Bot,
  Clock,
  ArrowDownRight,
  ArrowUpRight,
  TrendingUp,
  Zap,
  AlertCircle,
  Layers,
  ArrowUpDown,
  Sparkles,
} from 'lucide-react';

export function StaffTriageView({
  patients = [],
  department = {},
  providers = [],
  rooms = [],
  onStatusUpdate,
  onIntakeSubmit,
}) {
  const [filterEsi, setFilterEsi] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [showPhiMap, setShowPhiMap] = useState({});
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [assigningPatient, setAssigningPatient] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [aiRationale, setAiRationale] = useState('');
  const [renderNow] = useState(() => Date.now());

  const [intakeForm, setIntakeForm] = useState({
    legalFullName: '',
    dateOfBirth: '',
    mrn: '',
    chiefComplaint: '',
    esiLevel: 3,
    heartRate: 82,
    bpSystolic: 122,
    bpDiastolic: 78,
    oxygenSat: 98,
    respiratoryRate: 16,
    temperature: 98.6,
    painScore: 5,
  });

  const deptPatients = patients.filter(p => p.departmentId === department.id);
  const deptRooms = rooms.filter(r => r.departmentId === department.id);
  const deptProviders = providers.filter(p => p.departmentId === department.id);

  // Dedicated waiting queue order for exact position ranking
  const waitingPatientsList = deptPatients
    .filter(p => ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status))
    .sort((a, b) => b.calculatedPriorityScore - a.calculatedPriorityScore);

  const getQueueRank = (patientId) => {
    const idx = waitingPatientsList.findIndex(p => p.id === patientId);
    return idx >= 0 ? idx + 1 : null;
  };

  const filteredPatients = deptPatients.filter(p => {
    if (filterEsi !== 'all' && p.esiLevel !== Number(filterEsi)) return false;
    if (filterStatus === 'waiting' && !['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status)) return false;
    if (filterStatus === 'in_care' && p.status !== 'in_treatment') return false;
    if (filterStatus === 'discharged' && p.status !== 'discharged') return false;
    return true;
  }).sort((a, b) => {
    if (a.status === 'discharged' && b.status !== 'discharged') return 1;
    if (b.status === 'discharged' && a.status !== 'discharged') return -1;

    if (sortBy === 'wait') {
      return (b.estimatedWaitMinutes || 0) - (a.estimatedWaitMinutes || 0);
    }
    if (sortBy === 'arrival') {
      return new Date(a.arrivalTime).getTime() - new Date(b.arrivalTime).getTime();
    }
    if (sortBy === 'esi') {
      return a.esiLevel - b.esiLevel;
    }
    return b.calculatedPriorityScore - a.calculatedPriorityScore;
  });

  const togglePhi = (patientId) => {
    setShowPhiMap(prev => ({ ...prev, [patientId]: !prev[patientId] }));
  };

  const handleIntakeSubmit = async (e) => {
    e.preventDefault();
    if (!intakeForm.legalFullName || !intakeForm.chiefComplaint) return;

    await onIntakeSubmit({
      legalFullName: intakeForm.legalFullName,
      dateOfBirth: intakeForm.dateOfBirth,
      mrn: intakeForm.mrn,
      departmentId: department.id,
      chiefComplaint: intakeForm.chiefComplaint,
      esiLevel: Number(intakeForm.esiLevel),
      vitals: {
        heartRate: Number(intakeForm.heartRate),
        bloodPressureSystolic: Number(intakeForm.bpSystolic),
        bloodPressureDiastolic: Number(intakeForm.bpDiastolic),
        oxygenSaturation: Number(intakeForm.oxygenSat),
        respiratoryRate: Number(intakeForm.respiratoryRate),
        temperature: Number(intakeForm.temperature),
        painScore: Number(intakeForm.painScore),
      },
    });

    setShowIntakeModal(false);
  };

  const handleAiPredict = async () => {
    if (!intakeForm.chiefComplaint) {
      alert("Please enter a chief complaint first.");
      return;
    }
    setIsPredicting(true);
    setAiRationale('');
    try {
      const response = await fetch('/api/ai/predict-triage', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('pulseflow_token')}`
        },
        body: JSON.stringify({
          chiefComplaint: intakeForm.chiefComplaint,
          vitals: {
            heartRate: Number(intakeForm.heartRate),
            bloodPressureSystolic: Number(intakeForm.bpSystolic),
            bloodPressureDiastolic: Number(intakeForm.bpDiastolic),
            oxygenSaturation: Number(intakeForm.oxygenSat),
            respiratoryRate: Number(intakeForm.respiratoryRate),
            temperature: Number(intakeForm.temperature),
            painScore: Number(intakeForm.painScore),
          }
        })
      });
      const data = await response.json();
      if (data.success && data.data) {
        setIntakeForm(prev => ({ ...prev, esiLevel: data.data.esiLevel }));
        setAiRationale(data.data.rationale);
      } else {
        alert("AI Prediction Failed.");
      }
    } catch (err) {
      console.error(err);
      alert("AI Prediction Error.");
    } finally {
      setIsPredicting(false);
    }
  };

  const getUrgencyLabel = (level) => {
    switch(level) {
      case 1: return 'CRITICAL — Immediate';
      case 2: return 'Very Urgent (< 15 min)';
      case 3: return 'Urgent (needs attention)';
      case 4: return 'Less Urgent (can wait)';
      case 5: return 'Non-Urgent';
      default: return `Level ${level}`;
    }
  };

  const getEsiBadge = (level) => {
    switch (level) {
      case 1:
        return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/50 font-extrabold';
      case 2:
        return 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/50 font-bold';
      case 3:
        return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/50 font-semibold';
      case 4:
        return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/50';
      case 5:
        return 'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-700/40 dark:text-slate-300 dark:border-slate-600';
      default:
        return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'checked_in': return 'Just Arrived';
      case 'in_triage': return 'Nurse Assessing';
      case 'triage_completed': return 'Assessment Done';
      case 'waiting_for_bed': return 'Waiting for Room';
      case 'in_treatment': return 'With Doctor';
      case 'discharged': return 'Discharged';
      default: return status.replace(/_/g, ' ');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <span>{department.name} — Staff Triage Board</span>
            </h2>
            <span className="bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 text-xs px-2.5 py-0.5 rounded font-mono border border-teal-200 dark:border-teal-800 font-semibold">
              Staff Only
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage patients, check vitals, assign rooms, and update care status in real time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowIntakeModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs transition-colors shadow-sm cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Rapid Patient Intake</span>
          </button>
        </div>
      </div>

      {/* Urgency Legend */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">Urgency Levels:</span>
        {[
          { label: 'Critical', color: 'bg-red-500', text: 'text-red-700 dark:text-red-300', level: 1 },
          { label: 'Very Urgent', color: 'bg-orange-500', text: 'text-orange-700 dark:text-orange-300', level: 2 },
          { label: 'Urgent', color: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', level: 3 },
          { label: 'Less Urgent', color: 'bg-blue-500', text: 'text-blue-700 dark:text-blue-300', level: 4 },
          { label: 'Non-Urgent', color: 'bg-slate-400', text: 'text-slate-600 dark:text-slate-400', level: 5 },
        ].map(u => (
          <span key={u.level} className={`flex items-center gap-1.5 text-xs font-semibold ${u.text} px-2 py-1 rounded-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800`}>
            <span className={`w-2.5 h-2.5 rounded-full ${u.color}`} />
            {u.label}
          </span>
        ))}
      </div>

      {/* PulseFlow — Real-Time Telemetry Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-teal-200/80 dark:border-teal-800/60 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Live Queue Depth</span>
            <Activity className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-teal-700 dark:text-cyan-300 mt-1">
            {waitingPatientsList.length} <span className="text-xs font-sans font-normal text-slate-400">waiting</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {deptPatients.filter(p => p.status === 'in_treatment').length} in active examination bays
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Predicted Door-to-Doc</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">
            ~{department.averageWaitMinutes || 24} <span className="text-xs font-sans font-normal text-slate-400">mins</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> ESI Predictive Target &lt; 30m
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Critical Acuity (ESI 1–2)</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400 mt-1">
            {waitingPatientsList.filter(p => p.esiLevel <= 2).length} <span className="text-xs font-sans font-normal text-slate-400">emergent</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Auto-prioritized to top of queue
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Exam Bay Occupancy</span>
            <Bed className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">
            {department.occupiedBeds || 18}/{department.totalBeds || 24}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {deptProviders.length} active clinicians on unit
          </div>
        </div>
      </div>

      {/* Filter and Quick Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800/80 shadow-2xs">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter by Urgency:</span>
          </div>
          <div className="flex gap-1">
            {['all', '1', '2', '3', '4', '5'].map(val => (
              <button
                key={val}
                onClick={() => setFilterEsi(val)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  filterEsi === val
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {val === 'all' ? 'All' : `Level ${val}`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Sort:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-teal-500 font-semibold"
            >
              <option value="priority">Priority Score (Highest Risk First)</option>
              <option value="wait">Predicted Wait Time (Longest First)</option>
              <option value="arrival">Arrival Time (FIFO)</option>
              <option value="esi">Clinical Acuity (ESI 1 ➔ 5)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Show:</span>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="all">All Patients ({deptPatients.length})</option>
              <option value="waiting">Still in Waiting Queue ({waitingPatientsList.length})</option>
              <option value="in_care">In Care with Physician</option>
              <option value="discharged">Discharged</option>
            </select>
          </div>
        </div>
      </div>

      {/* Queue Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm transition-colors">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredPatients.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              No patients match the selected filter.
            </div>
          ) : (
            filteredPatients.map((patient) => {
              const isOverridden = patient.isPriorityOverridden;
              const isDischarged = patient.status === 'discharged';
              const showPhi = showPhiMap[patient.id];
              const rank = getQueueRank(patient.id);
              const parsedArrival = patient.arrivalTime ? new Date(patient.arrivalTime).getTime() : NaN;
              const elapsedMinutes = Number.isFinite(parsedArrival)
                ? Math.max(0, Math.floor((renderNow - parsedArrival) / 60000))
                : 0;

              return (
                <div
                  key={patient.id}
                  className={`p-5 transition-colors ${
                    isDischarged
                      ? 'opacity-60 bg-slate-50 dark:bg-slate-950/40'
                      : isOverridden
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-l-4 border-amber-500'
                      : patient.esiLevel === 1
                      ? 'bg-red-50/60 dark:bg-red-950/30 border-l-4 border-red-500'
                      : patient.esiLevel === 2
                      ? 'bg-orange-50/50 dark:bg-orange-950/20 border-l-4 border-orange-500'
                      : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Patient Core Info */}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        {/* Queue Rank Badge */}
                        {rank && !isDischarged && (
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-black inline-flex items-center gap-1 shadow-2xs ${
                            rank === 1
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white animate-pulse ring-2 ring-amber-400/30'
                              : rank <= 3
                              ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-teal-50 text-teal-800 border border-teal-200 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-800'
                          }`}>
                            {rank === 1 ? '⚡ #1 NEXT IN QUEUE' : `#${rank} IN QUEUE`}
                          </span>
                        )}

                        <span className="font-mono text-xl font-extrabold text-slate-900 dark:text-white tracking-wide">
                          {patient.displayToken}
                        </span>

                        <span className={`px-2.5 py-0.5 rounded-full text-xs border ${getEsiBadge(patient.esiLevel)}`}>
                          {getUrgencyLabel(patient.esiLevel)}
                        </span>

                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          patient.status === 'in_treatment' ? 'bg-teal-100 text-teal-800 border border-teal-300 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800' :
                          patient.status === 'waiting_for_bed' ? 'bg-indigo-100 text-indigo-800 border border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800' :
                          patient.status === 'in_triage' ? 'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800' :
                          patient.status === 'discharged' ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400' :
                          'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {getStatusLabel(patient.status)}
                        </span>

                        {isOverridden && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/20 dark:border-amber-500/50 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1">
                            <span>⚡ PRIORITY OVERRIDE</span>
                          </span>
                        )}

                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          Score: <span className="font-bold text-slate-900 dark:text-white">{patient.calculatedPriorityScore}</span>/100
                        </div>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {patient.chiefComplaint}
                      </p>

                      {/* Protected Health Info (PHI) toggle */}
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3 flex-wrap">
                        <button
                          onClick={() => togglePhi(patient.id)}
                          className="flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-teal-600 dark:hover:text-cyan-400 transition-colors cursor-pointer font-medium"
                        >
                          {showPhi ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{showPhi ? 'Hide Patient Details' : 'Show Patient Details (Name / Record No.)'}</span>
                        </button>

                        {showPhi && patient.phi && (
                          <span className="bg-teal-50 dark:bg-slate-950 px-2.5 py-1 rounded border border-teal-200 dark:border-cyan-800/60 text-teal-900 dark:text-cyan-300 font-mono font-medium animate-in fade-in">
                            {patient.phi.legalFullName} • DOB: {patient.phi.dateOfBirth} • {patient.phi.mrn}
                          </span>
                        )}

                        {patient.assignedRoomName && (
                          <span className="text-teal-700 dark:text-teal-300 font-bold flex items-center gap-1">
                            <DoorOpen className="w-3.5 h-3.5" />
                            {patient.assignedRoomName}
                          </span>
                        )}

                        {patient.assignedProviderName && (
                          <span className="text-slate-600 dark:text-slate-300">
                            MD: {patient.assignedProviderName}
                          </span>
                        )}
                      </div>

                      {/* Vital Signs Grid */}
                      {patient.vitals && (
                        <div className="flex items-center gap-2.5 flex-wrap pt-1 text-xs font-mono">
                          <span className={`px-2 py-0.5 rounded border ${
                            patient.vitals.heartRate > 100 || patient.vitals.heartRate < 55
                              ? 'bg-rose-50 border-rose-300 text-rose-700 dark:bg-slate-950 dark:border-rose-700 dark:text-rose-300 font-bold'
                              : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                          }`}>
                            HR: {patient.vitals.heartRate} bpm
                          </span>

                          <span className={`px-2 py-0.5 rounded border ${
                            patient.vitals.bloodPressureSystolic > 140 || patient.vitals.bloodPressureSystolic < 90
                              ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-slate-950 dark:border-amber-700 dark:text-amber-300 font-bold'
                              : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                          }`}>
                            BP: {patient.vitals.bloodPressureSystolic}/{patient.vitals.bloodPressureDiastolic}
                          </span>

                          <span className={`px-2 py-0.5 rounded border ${
                            patient.vitals.oxygenSaturation < 94
                              ? 'bg-rose-50 border-rose-400 text-rose-800 dark:bg-slate-950 dark:border-rose-600 dark:text-rose-300 font-extrabold'
                              : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                          }`}>
                            SpO2: {patient.vitals.oxygenSaturation}%
                          </span>

                          <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300">
                            Temp: {patient.vitals.temperature}°F
                          </span>

                          <span className={`px-2 py-0.5 rounded border ${
                            patient.vitals.painScore >= 7
                              ? 'bg-orange-50 border-orange-300 text-orange-800 dark:bg-slate-950 dark:border-orange-600 dark:text-orange-300 font-bold'
                              : 'bg-slate-100 border-slate-200 text-slate-700 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300'
                          }`}>
                            Pain: {patient.vitals.painScore}/10
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Right Queue Forecast & Action Buttons */}
                    {!isDischarged && (
                      <div className="flex flex-wrap lg:flex-col items-end gap-2.5 shrink-0">
                        {/* Queue Prediction Telemetry Block */}
                        <div className="hidden lg:flex flex-col items-end bg-slate-50 dark:bg-slate-950/80 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 text-right min-w-[150px]">
                          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                            <Clock className="w-3 h-3 text-teal-600 dark:text-cyan-400" />
                            <span>Predicted Wait</span>
                          </div>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span className="text-xl font-black font-mono text-teal-700 dark:text-cyan-400">
                              ~{patient.estimatedWaitMinutes ?? 15}
                            </span>
                            <span className="text-xs text-slate-500 font-semibold">mins</span>
                            {patient.waitTrend === 'rising' && (
                              <span className="inline-flex items-center text-[10px] font-bold text-rose-600 dark:text-rose-400 ml-1" title="Wait time increasing">
                                <ArrowUpRight className="w-3.5 h-3.5" /> ↑
                              </span>
                            )}
                            {patient.waitTrend === 'falling' && (
                              <span className="inline-flex items-center text-[10px] font-bold text-emerald-600 dark:text-emerald-400 ml-1" title="Wait time decreasing">
                                <ArrowDownRight className="w-3.5 h-3.5" /> ↓
                              </span>
                            )}
                          </div>
                          
                          <div className="mt-1 flex items-center justify-between w-full text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                            <span>Lobby: <strong className="text-slate-700 dark:text-slate-300 font-mono">{elapsedMinutes}m</strong></span>
                            <span>Score: <strong className="text-teal-700 dark:text-cyan-400 font-mono">{patient.calculatedPriorityScore || 0}</strong></span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {patient.status === 'checked_in' && (
                            <button
                              onClick={() => onStatusUpdate(patient.id, { status: 'in_triage' })}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
                            >
                              → Start Assessment
                            </button>
                          )}

                          {['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(patient.status) && (
                            <button
                              onClick={() => setAssigningPatient(patient)}
                              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                            >
                              <DoorOpen className="w-3.5 h-3.5" />
                              <span>Assign a Room</span>
                            </button>
                          )}

                          {patient.status === 'waiting_for_bed' && (
                            <button
                              onClick={() => onStatusUpdate(patient.id, { status: 'in_treatment' })}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
                            >
                              Doctor Has Arrived
                            </button>
                          )}

                          {patient.status === 'in_treatment' && (
                            <button
                              onClick={() => onStatusUpdate(patient.id, { status: 'discharged' })}
                              className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Mark as Discharged
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Room & Exam Bay Status Matrix */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bed className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Exam Rooms &amp; Beds — {deptRooms.length} Total
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Available
            </span>
            <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Occupied
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {deptRooms.map(room => (
            <div
              key={room.id}
              className={`p-3.5 rounded-xl border text-xs transition-colors ${
                room.status === 'occupied'
                  ? 'bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/60'
                  : 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800/50'
              }`}
            >
              <div className="font-bold text-slate-900 dark:text-white">{room.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{room.type}</div>
              <div className="mt-2 font-mono font-bold">
                {room.status === 'occupied' ? (
                  <span className="text-rose-700 dark:text-cyan-300 font-extrabold">{room.currentPatientToken || 'Occupied'}</span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Available</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: ASSIGN ROOM / BAY */}
      {assigningPatient && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Assign a Room — Patient {assigningPatient.displayToken}
              </h4>
              <button
                onClick={() => setAssigningPatient(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick a free room below. The patient will be called on the lobby screen and a chime will play.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {deptRooms.map(room => (
                <button
                  key={room.id}
                  onClick={async () => {
                    await onStatusUpdate(assigningPatient.id, {
                      status: 'in_treatment',
                      assignedRoomId: room.id,
                      assignedProviderId: deptProviders[0]?.id,
                    });
                    setAssigningPatient(null);
                  }}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                    room.status === 'occupied'
                      ? 'bg-slate-100 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                      : 'bg-slate-50 hover:bg-teal-50 border-slate-200 dark:bg-slate-950 dark:hover:bg-teal-950/40 dark:border-slate-700 hover:border-teal-500'
                  }`}
                  disabled={room.status === 'occupied'}
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{room.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{room.type}</div>
                  </div>
                  <div>
                    {room.status === 'occupied' ? (
                      <span className="text-xs text-rose-600 dark:text-rose-400 font-mono">In Use ({room.currentPatientToken})</span>
                    ) : (
                      <span className="text-xs text-teal-600 dark:text-teal-400 font-semibold">Assign This Room →</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RAPID CLINICAL INTAKE */}
      {showIntakeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <span>Rapid Clinical Intake & Triage</span>
              </h4>
              <button
                onClick={() => setShowIntakeModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIntakeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Patient Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={intakeForm.legalFullName}
                  onChange={e => setIntakeForm({ ...intakeForm, legalFullName: e.target.value })}
                  placeholder="e.g. Johnathan Doe"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={intakeForm.dateOfBirth}
                    onChange={e => setIntakeForm({ ...intakeForm, dateOfBirth: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Assigned ESI Level</label>
                  <select
                    value={intakeForm.esiLevel}
                    onChange={e => setIntakeForm({ ...intakeForm, esiLevel: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white font-bold"
                  >
                    <option value={1}>ESI 1 - Resuscitation (Immediate)</option>
                    <option value={2}>ESI 2 - Emergent (High Risk / &lt;15m)</option>
                    <option value={3}>ESI 3 - Urgent (Multiple Resources)</option>
                    <option value={4}>ESI 4 - Less Urgent (1 Resource)</option>
                    <option value={5}>ESI 5 - Non-Urgent (0 Resources)</option>
                  </select>
                  {aiRationale && (
                    <p className="mt-1 text-[10px] text-teal-600 dark:text-teal-400 italic">
                      AI Suggestion: {aiRationale}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Main Symptom / Reason for Visit</label>
                <textarea
                  required
                  rows={2}
                  value={intakeForm.chiefComplaint}
                  onChange={e => setIntakeForm({ ...intakeForm, chiefComplaint: e.target.value })}
                  placeholder="Describe symptoms, when they started, how severe, any allergies..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAiPredict}
                  disabled={isPredicting}
                  className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white text-xs font-semibold shadow-sm cursor-pointer transition-colors"
                >
                  <Bot className="w-4 h-4" />
                  {isPredicting ? 'AI is thinking...' : '✨ Auto-detect Urgency with AI'}
                </button>
              </div>

              {/* Triage Vitals */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Triage Vitals
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">Heart Rate</span>
                    <input
                      type="number"
                      value={intakeForm.heartRate}
                      onChange={e => setIntakeForm({ ...intakeForm, heartRate: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">BP Systolic</span>
                    <input
                      type="number"
                      value={intakeForm.bpSystolic}
                      onChange={e => setIntakeForm({ ...intakeForm, bpSystolic: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">BP Diastolic</span>
                    <input
                      type="number"
                      value={intakeForm.bpDiastolic}
                      onChange={e => setIntakeForm({ ...intakeForm, bpDiastolic: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">SpO2 (%)</span>
                    <input
                      type="number"
                      value={intakeForm.oxygenSat}
                      onChange={e => setIntakeForm({ ...intakeForm, oxygenSat: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">Temp (°F)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={intakeForm.temperature}
                      onChange={e => setIntakeForm({ ...intakeForm, temperature: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400 font-medium">Pain (0-10)</span>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={intakeForm.painScore}
                      onChange={e => setIntakeForm({ ...intakeForm, painScore: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-white font-mono mt-0.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowIntakeModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  ✓ Add Patient to Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
