import React from 'react';

/**
 * High-legibility metric box (flat 1px border, 16px radius, tabular numbers).
 */
export function StatBox({ label, value, hint, icon: Icon, className = '' }) {
  return (
    <div className={`rounded-card border border-line bg-bg/70 p-4 flex flex-col justify-between gap-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-[14px] font-bold text-muted">
        <span>{label}</span>
        {Icon && <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
      </div>
      <div className="text-[24px] font-bold text-ink leading-tight tabular-nums">{value}</div>
      {hint && <div className="text-[13px] text-muted">{hint}</div>}
    </div>
  );
}

