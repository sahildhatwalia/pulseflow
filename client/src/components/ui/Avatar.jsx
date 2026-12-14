import React from 'react';

const STATUS_DOT = {
  on_duty: 'bg-green-500',
  busy: 'bg-amber-500',
  off_duty: 'bg-slate-400',
};

function getInitials(name = '') {
  return name
    .replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'PF';
}

export function Avatar({ name = 'User', size = 'md', status, className = '' }) {
  const sizes = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
  };

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${sizes[size] || sizes.md} rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-bold flex items-center justify-center select-none`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
      {status && (
        <span
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
            STATUS_DOT[status] || STATUS_DOT.off_duty
          }`}
          title={status.replace(/_/g, ' ')}
        />
      )}
    </div>
  );
}

