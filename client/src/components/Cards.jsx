import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export const StatCard = ({ title, value, subtitle, trend, icon: Icon, className = '' }) => (
  <div className={`bg-surface border border-line rounded-card p-5 ${className}`}>
    <div className="flex items-start justify-between mb-2">
      <h3 className="text-[14px] font-bold text-muted">{title}</h3>
      {Icon && (
        <div className="p-2 bg-soft rounded-control text-primary">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
      )}
    </div>
    <div className="flex items-baseline gap-2">
      <span className="text-[28px] font-bold text-ink tabular-nums tracking-tight">{value}</span>
      {subtitle && <span className="text-[14px] text-muted">{subtitle}</span>}
    </div>
    {trend && (
      <div className="mt-2 text-[14px] font-bold text-low flex items-center gap-1">{trend}</div>
    )}
  </div>
);

export const RoleCard = ({ icon: Icon, title, description, selected, onClick, disabled }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={!disabled ? onClick : undefined}
    aria-pressed={selected}
    className={`p-5 rounded-card border text-left transition-colors flex flex-col items-start w-full cursor-pointer ${
      disabled ? 'opacity-50 cursor-not-allowed' : ''
    } ${
      selected
        ? 'border-primary bg-soft'
        : 'border-line bg-surface hover:border-primary/50 hover:bg-soft/40'
    }`}
  >
    <div
      className={`p-2.5 rounded-control mb-3 ${
        selected
          ? 'bg-primary text-white dark:text-[#0e1b1d]'
          : 'bg-bg text-primary border border-line'
      }`}
    >
      <Icon className="w-5 h-5" aria-hidden="true" />
    </div>
    <h3 className="text-[17px] font-bold text-ink mb-1">{title}</h3>
    <p className="text-[14px] text-muted mb-4">{description}</p>

    <div className="mt-auto flex items-center gap-2">
      <div
        className={`w-4 h-4 rounded-pill flex items-center justify-center border ${
          selected
            ? 'border-primary bg-primary text-white dark:text-[#0e1b1d]'
            : 'border-line bg-surface'
        }`}
      >
        {selected && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
      </div>
      <span className={`text-[13px] font-bold ${selected ? 'text-primary' : 'text-muted'}`}>
        {selected ? 'Selected' : 'Select profile'}
      </span>
    </div>
  </button>
);

export const Stepper = ({ steps, currentStep }) => (
  <nav aria-label="Registration steps" className="w-full">
    <ol className="grid grid-cols-3 gap-2">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isActive = index === currentStep;

        return (
          <li
            key={step.id}
            className={`rounded-card border p-3 flex items-center gap-2.5 ${
              isActive
                ? 'border-primary bg-soft'
                : isCompleted
                ? 'border-low/50 bg-surface'
                : 'border-line bg-surface'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-pill flex items-center justify-center text-[14px] font-bold shrink-0 border ${
                isActive
                  ? 'bg-primary border-primary text-white dark:text-[#0e1b1d]'
                  : isCompleted
                  ? 'bg-low border-low text-white dark:text-[#0e1b1d]'
                  : 'bg-bg border-line text-muted'
              }`}
            >
              {isCompleted ? <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> : index + 1}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-bold uppercase tracking-wide text-muted">
                Step {index + 1}
              </div>
              <div className="text-[14px] font-bold text-ink truncate">{step.title}</div>
            </div>
          </li>
        );
      })}
    </ol>
  </nav>
);
