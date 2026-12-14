import React from 'react';

export const Input = React.forwardRef(function Input(
  {
    label,
    hint,
    error,
    leftIcon: LeftIcon,
    icon: IconAlias,
    rightElement,
    tabular = false,
    className = '',
    id,
    ...props
  },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : undefined);
  const IconComp = LeftIcon || IconAlias;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-[15px] font-bold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        {IconComp && (
          <IconComp
            className="w-5 h-5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : 'false'}
          className={`w-full rounded-control border bg-surface text-[17px] text-ink placeholder:text-muted/75 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            IconComp ? 'pl-11' : 'pl-3.5'
          } ${rightElement ? 'pr-11' : 'pr-3.5'} ${tabular ? 'font-mono tabular-nums' : ''} py-2.5 ${
            error ? 'border-high' : 'border-line hover:border-primary/60 focus:border-primary'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2">{rightElement}</div>
        )}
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
