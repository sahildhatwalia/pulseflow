import React from 'react';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

const LEVEL_STYLES = {
  low: {
    label: 'Low',
    pill: 'bg-soft text-low border-low/40',
    dot: 'bg-low',
    Icon: CheckCircle2,
  },
  mid: {
    label: 'Medium',
    pill: 'bg-soft text-mid border-mid/40',
    dot: 'bg-mid',
    Icon: Clock,
  },
  high: {
    label: 'High',
    pill: 'bg-soft text-high border-high/40',
    dot: 'bg-high',
    Icon: AlertTriangle,
  },
};

/**
 * Accessible Low / Medium / High pill. Always renders explicit text + icon/dot, never color alone.
 */
export function LevelPill({ level = 'low', label, className = '' }) {
  const key = level === 'high' ? 'high' : level === 'mid' || level === 'medium' ? 'mid' : 'low';
  const meta = LEVEL_STYLES[key];
  const Icon = meta.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-[14px] font-bold leading-none ${meta.pill} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label || meta.label}</span>
    </span>
  );
}

