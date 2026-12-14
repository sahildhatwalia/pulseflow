import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef(
  (
    {
      className = '',
      containerClassName = '',
      label,
      hint,
      error,
      options = [],
      placeholder = 'Select an option...',
      id: providedId,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = providedId || generatedId;
    const errorId = `${selectId}-error`;

    return (
      <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
        {label && (
          <label
            htmlFor={selectId}
            className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? errorId : undefined}
            className={`w-full appearance-none rounded-lg border bg-white dark:bg-slate-950 px-3 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none transition-all focus:ring-2 cursor-pointer ${
              error
                ? 'border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-teal-500 focus:ring-teal-500/20'
            } ${className}`}
            {...props}
          >
            {children ? (
              children
            ) : (
              <>
                {placeholder && (
                  <option value="" disabled hidden>
                    {placeholder}
                  </option>
                )}
                {options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </>
            )}
          </select>
          <ChevronDown
            className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
        {error && (
          <span id={errorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
        {!error && hint && (
          <span className="text-xs text-slate-500 dark:text-slate-400">{hint}</span>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

