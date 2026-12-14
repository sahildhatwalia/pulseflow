import React from 'react';

/**
 * Lightweight div-based bar chart for hourly queue predictions (fast on low-end Android phones).
 * Highlights quietest hour in --color-low (green) and selected hour in --color-primary.
 */
export function BarChart({
  data = [],
  selectedHour,
  quietestHour,
  onSelectHour,
  className = '',
}) {
  if (!Array.isArray(data) || data.length === 0) return null;

  const maxWait = Math.max(20, ...data.map((d) => Number(d.expectedWaitMinutes ?? d.averageWait ?? 0)));

  return (
    <div className={`space-y-3 ${className}`} role="region" aria-label="Expected wait by hour">
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[540px] h-56 flex items-end gap-2 pt-6 px-2 border-b border-line">
          {data.map((item) => {
            const hour = Number(item.hour);
            const wait = Math.max(0, Math.round(Number(item.expectedWaitMinutes ?? item.averageWait ?? 0)));
            const heightPct = Math.max(10, Math.round((wait / maxWait) * 100));
            const isSelected = Number(selectedHour) === hour;
            const isQuietest = Number(quietestHour) === hour;

            let barColor = 'bg-primary/25 hover:bg-primary/40 border border-line';
            let badgeText = '';
            if (isSelected) {
              barColor = 'bg-primary border border-primary';
              badgeText = 'Selected';
            } else if (isQuietest) {
              barColor = 'bg-low border border-low';
              badgeText = 'Best';
            }

            return (
              <button
                key={hour}
                type="button"
                onClick={() => onSelectHour && onSelectHour(hour)}
                aria-label={`${item.label}: estimated ${wait} minutes wait${isQuietest ? ' (quietest hour)' : ''}${isSelected ? ' (selected)' : ''}`}
                aria-pressed={isSelected}
                className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-accent"
              >
                <span className="text-[12px] font-bold tabular-nums text-ink">
                  {wait}m
                </span>
                <div className="w-full flex-1 flex items-end justify-center px-0.5">
                  <div
                    className={`w-full max-w-[34px] rounded-t-[8px] transition-[height,background-color] duration-200 relative ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  >
                    {badgeText && (
                      <span className="sr-only">{badgeText}</span>
                    )}
                  </div>
                </div>
                <span
                  className={`text-[12px] font-bold whitespace-nowrap ${
                    isSelected ? 'text-primary' : isQuietest ? 'text-low' : 'text-muted'
                  }`}
                >
                  {item.shortLabel || item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

