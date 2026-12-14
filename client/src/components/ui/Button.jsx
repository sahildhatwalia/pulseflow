import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-primary text-white dark:text-[#0e1b1d] hover:opacity-90 border border-transparent',
  secondary:
    'bg-soft text-ink hover:opacity-90 border border-line',
  outline:
    'bg-surface text-ink border border-line hover:bg-soft/70',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-soft/60 border border-transparent',
  danger:
    'bg-high text-white dark:text-[#0e1b1d] hover:opacity-90 border border-transparent',
  subtle:
    'bg-soft/80 text-primary hover:bg-soft border border-line',
};

const SIZES = {
  xs: 'h-8 px-3 text-[13px] rounded-control gap-1.5',
  sm: 'h-10 px-3.5 text-[15px] rounded-control gap-1.5',
  md: 'h-11 px-4 text-[16px] rounded-control gap-2',
  lg: 'h-12 px-5 text-[17px] rounded-control gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  isLoading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const busy = loading || isLoading;
  return (
    <button
      type={type}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center font-bold transition-colors select-none whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {busy && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
