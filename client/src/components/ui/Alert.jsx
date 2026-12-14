import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const ALERT_STYLES = {
  info: {
    box: 'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:border-sky-800/60',
    icon: Info,
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  success: {
    box: 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800/60',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  warning: {
    box: 'bg-amber-50 text-amber-950 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/60',
    icon: AlertTriangle,
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  error: {
    box: 'bg-red-50 text-red-900 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800/60',
    icon: AlertCircle,
    iconColor: 'text-red-600 dark:text-red-400',
  },
};

export function Alert({ type = 'info', title, children, className = '' }) {
  const cfg = ALERT_STYLES[type] || ALERT_STYLES.info;
  const Icon = cfg.icon;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`p-3.5 rounded-xl border flex items-start gap-3 ${cfg.box} ${className}`}
    >
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${cfg.iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <h4 className="font-semibold text-xs sm:text-sm mb-0.5">{title}</h4>}
        <div className="text-xs sm:text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

