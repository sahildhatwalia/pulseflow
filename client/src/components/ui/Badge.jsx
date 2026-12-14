import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Clock,
  CheckCircle2,
  CircleDot,
  Stethoscope,
  BedDouble,
  LogOut,
  Sparkles,
  Ban,
} from 'lucide-react';

const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  primary: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800',
  info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800',
  success: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/70 dark:text-green-300 dark:border-green-800',
  warning: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  orange: 'bg-orange-50 text-orange-900 border-orange-200 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800',
  danger: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800',
};

export function Badge({ children, variant = 'neutral', className = '', ...props }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-tight leading-tight whitespace-nowrap ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral
      } ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * Semantic ESI 1-5 colors (consistent everywhere):
 * 1: Red (Resuscitation)
 * 2: Orange (Emergent)
 * 3: Amber (Urgent)
 * 4: Green (Less Urgent)
 * 5: Blue (Non-Urgent)
 */
export const ESI_META = {
  1: {
    level: 1,
    short: 'ESI 1',
    label: 'Resuscitation',
    targetMinutes: 0,
    icon: AlertOctagon,
    dot: 'bg-red-600 dark:bg-red-500',
    borderLeft: 'border-l-red-600 dark:border-l-red-500',
    classes: 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/80 dark:text-red-200 dark:border-red-800',
  },
  2: {
    level: 2,
    short: 'ESI 2',
    label: 'Emergent',
    targetMinutes: 15,
    icon: AlertTriangle,
    dot: 'bg-orange-600 dark:bg-orange-500',
    borderLeft: 'border-l-orange-600 dark:border-l-orange-500',
    classes: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/80 dark:text-orange-200 dark:border-orange-800',
  },
  3: {
    level: 3,
    short: 'ESI 3',
    label: 'Urgent',
    targetMinutes: 30,
    icon: Clock,
    dot: 'bg-amber-500',
    borderLeft: 'border-l-amber-500',
    classes: 'bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800',
  },
  4: {
    level: 4,
    short: 'ESI 4',
    label: 'Less Urgent',
    targetMinutes: 60,
    icon: CheckCircle2,
    dot: 'bg-green-600 dark:bg-green-500',
    borderLeft: 'border-l-green-600 dark:border-l-green-500',
    classes: 'bg-green-100 text-green-900 border-green-300 dark:bg-green-950/80 dark:text-green-200 dark:border-green-800',
  },
  5: {
    level: 5,
    short: 'ESI 5',
    label: 'Non-Urgent',
    targetMinutes: 120,
    icon: CircleDot,
    dot: 'bg-blue-600 dark:bg-blue-500',
    borderLeft: 'border-l-blue-600 dark:border-l-blue-500',
    classes: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-800',
  },
};

export function EsiBadge({ level = 3, showLabel = true, className = '' }) {
  const meta = ESI_META[Number(level)] || ESI_META[3];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-bold tracking-tight whitespace-nowrap ${meta.classes} ${className}`}
      aria-label={`Acuity ${meta.short}: ${meta.label}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span className="font-mono">{meta.short}</span>
      {showLabel && <span className="font-semibold opacity-90">· {meta.label}</span>}
    </span>
  );
}

const STATUS_META = {
  checked_in: { label: 'Checked In', variant: 'neutral', icon: Clock },
  in_triage: { label: 'In Triage', variant: 'warning', icon: Stethoscope },
  triage_completed: { label: 'Triage Done', variant: 'info', icon: CheckCircle2 },
  waiting_for_bed: { label: 'Awaiting Bay', variant: 'orange', icon: BedDouble },
  in_treatment: { label: 'In Treatment', variant: 'primary', icon: Stethoscope },
  ready_for_discharge: { label: 'Ready Discharge', variant: 'success', icon: CheckCircle2 },
  discharged: { label: 'Discharged', variant: 'neutral', icon: LogOut },
  // Room bay statuses
  vacant: { label: 'Available', variant: 'success', icon: CheckCircle2 },
  available: { label: 'Available', variant: 'success', icon: CheckCircle2 },
  occupied: { label: 'Occupied', variant: 'danger', icon: BedDouble },
  cleaning: { label: 'Cleaning', variant: 'warning', icon: Sparkles },
  blocked: { label: 'Blocked', variant: 'neutral', icon: Ban },
};

export function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] || {
    label: String(status || 'Unknown').replace(/_/g, ' '),
    variant: 'neutral',
    icon: CircleDot,
  };
  const Icon = meta.icon;

  return (
    <Badge variant={meta.variant} className={`capitalize ${className}`}>
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

