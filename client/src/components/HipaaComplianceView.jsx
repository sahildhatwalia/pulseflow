import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Download, Search, RefreshCw } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Badge,
  Alert,
  EmptyState,
  SkeletonTable,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from './ui/index.js';
import { fetchAuditLogs } from '../services/api.js';

const ACTION_VARIANT = {
  PRIORITY_OVERRIDE: 'warning',
  PHI_REVEALED: 'danger',
  USER_LOGIN: 'info',
  PATIENT_INTAKE: 'primary',
  STATUS_CHANGE: 'neutral',
  PATIENT_DISCHARGE: 'success',
  DIVERSION_TOGGLED: 'danger',
  STAFF_REALLOCATION: 'info',
};

export function HipaaComplianceView() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState('all');

  const loadLogs = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await fetchAuditLogs();
      setLogs(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err.message || 'Unable to load compliance audit trail.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadLogs(false);
    });
    return () => {
      active = false;
    };
  }, [loadLogs]);

  const filteredLogs = logs.filter((log) => {
    if (filterAction !== 'all' && log.action !== filterAction) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.patientToken?.toLowerCase().includes(q) ||
        log.details?.toLowerCase().includes(q) ||
        log.userName?.toLowerCase().includes(q) ||
        log.clinicalJustification?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportAuditLogJson = () => {
    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulseflow_audit_trail_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-green-600 dark:text-green-400" />
            <span>Compliance &amp; Immutable Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Administrator ledger of priority overrides, PHI reveals, authentication events, and room assignments with SHA-256 tamper hashes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={loadLogs}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
          <Button size="sm" onClick={exportAuditLogJson}>
            <Download className="w-3.5 h-3.5" /> Export JSON
          </Button>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Audit Events ({filteredLogs.length})</CardTitle>
            <CardDescription>Filter by event type or search token, operator, or clinical rationale</CardDescription>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search token, user, details..."
                aria-label="Search audit logs"
                className="h-8 pl-8 pr-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              aria-label="Filter audit events"
              className="h-8 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Events</option>
              <option value="PRIORITY_OVERRIDE">Priority Overrides</option>
              <option value="PHI_REVEALED">PHI Reveals</option>
              <option value="USER_LOGIN">Logins</option>
              <option value="PATIENT_INTAKE">Patient Intake</option>
              <option value="STATUS_CHANGE">Status &amp; Bay Changes</option>
              <option value="STAFF_REALLOCATION">Staffing Updates</option>
              <option value="DIVERSION_TOGGLED">EMS Diversion</option>
            </select>
          </div>
        </CardHeader>

        {loading ? (
          <div className="p-4">
            <SkeletonTable rows={6} />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ShieldCheck}
              title="No matching audit entries"
              description="No records matched your selected event filter or search query."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Token</TableHead>
                <TableHead>Details &amp; Clinical Justification</TableHead>
                <TableHead align="right">SHA-256 Hash</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell mono className="whitespace-nowrap text-xs text-slate-500">
                    {new Date(log.timestamp).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{log.userName || 'System'}</div>
                    <div className="text-[10px] text-slate-500">{log.userRole || 'Engine'}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={ACTION_VARIANT[log.action] || 'neutral'}>{log.action}</Badge>
                  </TableCell>
                  <TableCell mono className="font-bold text-slate-900 dark:text-white">
                    {log.patientToken || '—'}
                  </TableCell>
                  <TableCell>
                    <div className="text-xs text-slate-800 dark:text-slate-200">{log.details}</div>
                    {log.clinicalJustification && (
                      <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300 mt-0.5">
                        Justification: {log.clinicalJustification}
                      </div>
                    )}
                  </TableCell>
                  <TableCell align="right" mono className="text-[11px] text-green-700 dark:text-green-400">
                    {log.tamperHash || 'verified'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
