import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Cell,
} from 'recharts';
import { BarChart3, Download, Calendar, RefreshCw } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Alert,
  SkeletonCard,
  Skeleton,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
} from './ui/index.js';
import { fetchAnalytics } from '../services/api.js';

const PRESET_RANGES = [
  { id: 'today', label: 'Today (24h)' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'custom', label: 'Custom Range' },
];

export function AnalyticsView() {
  const [range, setRange] = useState('today');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await fetchAnalytics({ range, startDate, endDate });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load hospital analytics.');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadAnalytics(false);
    });
    return () => {
      active = false;
    };
  }, [loadAnalytics]);

  const handleExportCsv = () => {
    if (!data) return;
    const rows = [
      ['Department', 'Patients', 'Current Avg Wait (m)', 'Door-to-Doctor (m)', 'Avg LOS (m)', 'LWBS (%)', 'Bed Turnover (x)', 'SLA Met (%)'],
      ...(data.departmentThroughput || []).map((d) => [
        `"${d.name}"`,
        d.totalPatientsToday,
        d.currentWaitTimeAvg,
        d.doorToDoctorAvg,
        d.lengthOfStayAvg,
        d.lwbsRate,
        d.bedTurnoverRate,
        d.targetMetPercentage,
      ]),
    ];
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pulseflow_analytics_${range}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert type="error" title="Analytics Load Error">
        <div className="flex items-center justify-between gap-3">
          <span>{error}</span>
          <Button size="xs" variant="outline" onClick={loadAnalytics}>
            <RefreshCw className="w-3 h-3" /> Retry
          </Button>
        </div>
      </Alert>
    );
  }

  const { kpis = {}, departmentThroughput = [], hourlySurgeData = [], acuityDistribution = [] } = data || {};

  return (
    <div className="space-y-6">
      {/* Header & Date Range Picker */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <span>Hospital Throughput &amp; Queue Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live clinical SLA telemetry, door-to-doctor velocity, LWBS tracking, and bed turnover metrics.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {PRESET_RANGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setRange(p.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  range === p.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Start date"
                className="bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none"
              />
              <span className="text-slate-400">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End date"
                className="bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>
          )}

          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Door-to-Doctor', val: `${kpis.averageDoorToDoctor ?? 0}m`, sub: 'Target < 30m' },
          { label: 'Avg Length of Stay', val: `${kpis.averageLengthOfStay ?? 0}m`, sub: 'Check-in to discharge' },
          { label: 'LWBS Rate', val: `${kpis.lwbsRate ?? 0}%`, sub: 'Target < 2.0%' },
          { label: 'Census Volume', val: kpis.totalPatientsTreated ?? 0, sub: 'Patients tracked' },
          { label: 'Bed Turnover', val: `${kpis.bedTurnoverVelocity ?? 0}x`, sub: 'Pts / Bay / Day' },
          { label: 'HIPAA Audit Score', val: `${kpis.hipaaComplianceScore ?? 100}%`, sub: 'Tamper-verified' },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {item.label}
            </div>
            <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
              {item.val}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">{item.sub}</div>
          </Card>
        ))}
      </div>

      {/* Recharts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Hourly Surge &amp; Wait Trajectory</CardTitle>
              <CardDescription>Arrivals, discharges, and average wait minutes across shifts</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlySurgeData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <RechartsTooltip contentStyle={{ borderRadius: '0.75rem', fontSize: '12px' }} />
                <Area type="monotone" dataKey="arrivals" name="Arrivals" stroke="#0d9488" fill="#0d9488" fillOpacity={0.18} />
                <Area type="monotone" dataKey="discharges" name="Discharges" stroke="#0284c7" fill="#0284c7" fillOpacity={0.15} />
                <Area type="monotone" dataKey="averageWait" name="Avg Wait (min)" stroke="#d97706" fill="#d97706" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Door-to-Doctor &amp; Acuity Distribution</CardTitle>
              <CardDescription>ESI 1 (Red) through ESI 5 (Blue) live distribution</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={acuityDistribution} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <RechartsTooltip contentStyle={{ borderRadius: '0.75rem', fontSize: '12px' }} />
                <Bar dataKey="count" name="Patients" radius={[6, 6, 0, 0]}>
                  {acuityDistribution.map((entry) => (
                    <Cell key={entry.esiLevel} fill={entry.color || '#0d9488'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Department Throughput Table */}
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Unit Performance &amp; SLA Benchmarks</CardTitle>
            <CardDescription>Aggregated metrics across all clinical units</CardDescription>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <tr>
              <TableHead>Unit</TableHead>
              <TableHead align="right">Volume</TableHead>
              <TableHead align="right">Door-to-MD</TableHead>
              <TableHead align="right">Avg LOS</TableHead>
              <TableHead align="right">LWBS</TableHead>
              <TableHead align="right">Bed Turnover</TableHead>
              <TableHead align="right">SLA Met</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {departmentThroughput.map((d) => (
              <TableRow key={d.departmentId}>
                <TableCell className="font-bold text-slate-900 dark:text-white">{d.name}</TableCell>
                <TableCell align="right" mono>{d.totalPatientsToday}</TableCell>
                <TableCell align="right" mono className="text-teal-700 dark:text-teal-300 font-bold">
                  {d.doorToDoctorAvg}m
                </TableCell>
                <TableCell align="right" mono>{d.lengthOfStayAvg}m</TableCell>
                <TableCell align="right" mono>{d.lwbsRate}%</TableCell>
                <TableCell align="right" mono>{d.bedTurnoverRate}x</TableCell>
                <TableCell align="right">
                  <Badge variant={d.targetMetPercentage >= 90 ? 'success' : 'warning'}>
                    {d.targetMetPercentage}%
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
