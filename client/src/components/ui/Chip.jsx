import React from 'react';

export function Chip({
  children,
  active = false,
  onClick,
  className = '',
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-[14px] font-bold transition-colors whitespace-nowrap';
  const tone = active
    ? 'bg-primary text-white dark:text-[#0e1b1d] border-primary'
    : 'bg-surface text-ink border-line hover:bg-soft hover:border-primary/50';

  if (onClick || type === 'submit') {
    return (
      <button type={type} onClick={onClick} className={`${base} ${tone} cursor-pointer ${className}`} {...props}>
        {children}
      </button>
    );
  }

  return (
    <span className={`${base} ${tone} ${className}`} {...props}>
      {children}
    </span>
  );
}

