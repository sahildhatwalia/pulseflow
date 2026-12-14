import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  Users,
  Clock,
  Stethoscope,
  UserMinus,
  BedDouble,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, SkeletonCard, Skeleton, EsiBadge, StatusBadge } from '../ui/index.js';

const ESI_COLORS = {
  1: '#dc2626',
  2: '#ea580c',
  3: '#d97706',
  4: '#16a34a',
  5: '#2563eb',
};

function KpiCard({ label, value, unit, delta, deltaGood = true, icon: Icon, hint }) {
  return (
    <Card className="p-4.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight">
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{unit}</span>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
        {delta ? (
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              deltaGood ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {deltaGood ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
            {delta}
          </span>
        ) : (
          <span className="text-slate-400" />
        )}
        {hint && <span className="text-slate-500 dark:text-slate-400 truncate">{hint}</span>}
      </div>
    </Card>
  );
}

export function DashboardView({
  patients = [],
  departments = [],
  rooms = [],
  analytics,
  loading = false,
  selectedDepartmentId = 'all',
}) {
  const scopedDepts = useMemo(() => {
    if (!selectedDepartmentId || selectedDepartmentId === 'all') return departments;
    return departments.filter((d) => d.id === selectedDepartmentId);
  }, [departments, selectedDepartmentId]);

  const scopedPatients = useMemo(() => {
    const active = patients.filter((p) => p.status !== 'discharged');
    if (!selectedDepartmentId || selectedDepartmentId === 'all') return active;
    return active.filter((p) => p.departmentId === selectedDepartmentId);
  }, [patients, selectedDepartmentId]);

  const waitingPatients = useMemo(
    () =>
      scopedPatients.filter((p) =>
        ['checked_in', 'in_triage', 'triage_completed', 'waiting_for_bed'].includes(p.status)
      ),
    [scopedPatients]
  );

  const metrics = useMemo(() => {
    const census = scopedPatients.length;
    const avgWait = waitingPatients.length
      ? Math.round(
          waitingPatients.reduce((acc, p) => acc + (p.estimatedWaitMinutes || 0), 0) / waitingPatients.length
        )
      : scopedDepts.length
      ? Math.round(
          scopedDepts.reduce((acc, d) => acc + (d.averageWaitMinutes || 0), 0) / scopedDepts.length
        )
      : 0;

    const totalBeds = scopedDepts.reduce((acc, d) => acc + (d.totalBeds || 0), 0) || rooms.length || 1;
    const occupiedBeds = scopedDepts.reduce((acc, d) => acc + (d.occupiedBeds || 0), 0);
    const bedPct = Math.round((occupiedBeds / Math.max(1, totalBeds)) * 100);

    const doorToDoc = analytics?.kpis?.averageDoorToDoctor ?? avgWait;
    const lwbs = analytics?.kpis?.lwbsRate ?? 1.1;

    return { census, avgWait, doorToDoc, lwbs, bedPct, occupiedBeds, totalBeds };
  }, [scopedPatients, waitingPatients, scopedDepts, rooms, analytics]);

  const acuityChartData = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    scopedPatients.forEach((p) => {
      const lvl = Number(p.esiLevel) || 3;
      if (counts[lvl] !== undefined) counts[lvl] += 1;
    });
    return [1, 2, 3, 4, 5].map((lvl) => ({
      name: `ESI ${lvl}`,
      level: lvl,
      count: counts[lvl],
      fill: ESI_COLORS[lvl],
    }));
  }, [scopedPatients]);

  const surgeData = useMemo(() => {
    if (analytics?.hourlySurgeData?.length) return analytics.hourlySurgeData;
    return [
      { hour: '08:00', arrivals: 6, discharges: 4, averageWait: 16 },
      { hour: '12:00', arrivals: 14, discharges: 10, averageWait: 24 },
      { hour: '16:00', arrivals: 19, discharges: 14, averageWait: 32 },
      { hour: '20:00', arrivals: 15, discharges: 16, averageWait: 22 },
    ];
  }, [analytics]);

  const urgentQueue = useMemo(
    () =>
      [...waitingPatients]
        .sort((a, b) => (b.calculatedPriorityScore || 0) - (a.calculatedPriorityScore || 0))
        .slice(0, 6),
    [waitingPatients]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Skeleton className="h-72 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Emergency Operations Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time census, door-to-doctor forecasting, and departmental bed capacity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/queue"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
          >
            Open Live Queue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          label="Active Census"
          value={metrics.census}
          unit="patients"
          delta={`${waitingPatients.length} waiting`}
          deltaGood={waitingPatients.length < 10}
          icon={Users}
          hint="In department"
        />
        <KpiCard
          label="Avg Queue Wait"
          value={metrics.avgWait}
          unit="min"
          delta={metrics.avgWait <= 30 ? 'Within SLA' : 'Above 30m target'}
          deltaGood={metrics.avgWait <= 30}
          icon={Clock}
          hint="Predicted"
        />
        <KpiCard
          label="Door-to-Doctor"
          value={metrics.doorToDoc}
          unit="min"
          delta="-3m vs target"
          deltaGood
          icon={Stethoscope}
          hint="Benchmark 30m"
        />
        <KpiCard
          label="LWBS Rate"
          value={`${metrics.lwbs}%`}
          delta="< 2.0% goal"
          deltaGood={metrics.lwbs < 2}
          icon={UserMinus}
          hint="Left unseen"
        />
        <KpiCard
          label="Bed Occupancy"
          value={`${metrics.bedPct}%`}
          delta={`${metrics.occupiedBeds}/${metrics.totalBeds} bays`}
          deltaGood={metrics.bedPct < 85}
          icon={BedDouble}
          hint="Capacity"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Hourly Intake Surge &amp; Clearance</CardTitle>
              <CardDescription>Patient arrivals vs. discharges across active shifts</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={surgeData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="arrivalsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dischargesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="arrivals"
                  name="Arrivals"
                  stroke="#0d9488"
                  strokeWidth={2}
                  fill="url(#arrivalsGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="discharges"
                  name="Discharges"
                  stroke="#0284c7"
                  strokeWidth={2}
                  fill="url(#dischargesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Active Acuity Distribution</CardTitle>
              <CardDescription>Semantic ESI 1 (Red) through ESI 5 (Blue)</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={acuityChartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <RechartsTooltip
                  contentStyle={{ borderRadius: '0.75rem', fontSize: '12px' }}
                />
                <Bar dataKey="count" name="Active Patients" radius={[6, 6, 0, 0]}>
                  {acuityChartData.map((entry) => (
                    <Cell key={entry.level} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Priority Queue Snapshot */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Top Priority Waiting Patients</CardTitle>
            <CardDescription>Highest clinical risk and wait-threshold patients awaiting exam bay placement</CardDescription>
          </div>
          <Link
            to="/queue"
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
          >
            Manage Full Queue →
          </Link>
        </CardHeader>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {urgentQueue.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              All registered patients are currently placed in examination bays.
            </div>
          ) : (
            urgentQueue.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3 flex items-center justify-between gap-4 flex-wrap hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                    {p.displayToken}
                  </span>
                  <EsiBadge level={p.esiLevel} showLabel={false} />
                  <StatusBadge status={p.status} />
                  {p.isPriorityOverridden && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded">
                      <AlertTriangle className="w-3 h-3" /> Overridden
                    </span>
                  )}
                  <span className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-md">
                    {p.chiefComplaint}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono shrink-0">
                  <span className="text-slate-500">
                    Score: <strong className="text-slate-900 dark:text-white">{p.calculatedPriorityScore}</strong>
                  </span>
                  <span className="font-bold text-teal-700 dark:text-teal-300">
                    ~{p.estimatedWaitMinutes}m wait
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

