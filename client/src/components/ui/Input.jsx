import React, { useId } from 'react';

export const Input = React.forwardRef(
  (
    {
      className = '',
      containerClassName = '',
      label,
      hint,
      error,
      icon: Icon,
      rightElement,
      tabular = false,
      id: providedId,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = providedId || generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    return (
      <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            className={`w-full rounded-lg border bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-all focus:ring-2 ${
              Icon ? 'pl-9' : ''
            } ${rightElement ? 'pr-9' : ''} ${tabular ? 'font-mono tabular-nums' : ''} ${
              error
                ? 'border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-300 dark:border-slate-700 focus:border-teal-600 dark:focus:border-teal-500 focus:ring-teal-500/20'
            } disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-900 ${className}`}
            {...props}
          />
          {rightElement && (
            <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center">
              {rightElement}
            </div>
          )}
        </div>
        {error && (
          <span id={errorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
        {!error && hint && (
          <span id={hintId} className="text-xs text-slate-500 dark:text-slate-400">
            {hint}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

