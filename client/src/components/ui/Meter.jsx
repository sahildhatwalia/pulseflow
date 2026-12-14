import React from 'react';

const TONE_BAR = {
  primary: 'bg-primary',
  low: 'bg-low',
  mid: 'bg-mid',
  high: 'bg-high',
};

/**
 * Flat progress / crowd meter bar with accessible ARIA progressbar attributes.
 */
export function Meter({
  value = 0,
  max = 100,
  tone = 'primary',
  label,
  valueLabel,
  className = '',
}) {
  const pct = Math.max(0, Math.min(100, Math.round((Number(value) / Math.max(1, Number(max))) * 100)));

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || valueLabel) && (
        <div className="flex items-center justify-between text-[14px] text-muted font-bold">
          <span>{label}</span>
          <span className="tabular-nums text-ink">{valueLabel ?? `${pct}%`}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Queue progress'}
        className="w-full h-3 rounded-pill bg-soft border border-line overflow-hidden"
      >
        <div
          className={`h-full rounded-pill transition-[width] duration-300 ${TONE_BAR[tone] || TONE_BAR.primary}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

