import React from 'react';

export function Tabs({ items = [], value, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-control bg-bg border border-line ${className}`}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(item.value)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control text-[14px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-surface text-primary border border-line'
                : 'text-muted hover:text-ink border border-transparent'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`px-2 py-0.5 rounded-pill text-[12px] font-mono tabular-nums ${
                  isActive ? 'bg-soft text-primary' : 'bg-line/60 text-muted'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
