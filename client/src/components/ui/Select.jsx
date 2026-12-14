import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef(function Select(
  { label, hint, error, options, children, className = '', id, ...props },
  ref
) {
  const selectId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-[15px] font-bold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? 'true' : 'false'}
          className={`w-full appearance-none rounded-control border bg-surface text-[17px] text-ink pl-3.5 pr-10 py-2.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            error ? 'border-high' : 'border-line hover:border-primary/60 focus:border-primary'
          } ${className}`}
          {...props}
        >
          {Array.isArray(options)
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p role="alert" aria-live="polite" className="text-[14px] text-high font-bold">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[14px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
});
