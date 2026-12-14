import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const ALERT_STYLES = {
  info: {
    box: 'bg-soft text-ink border-primary/35',
    icon: Info,
    iconColor: 'text-primary',
  },
  success: {
    box: 'bg-soft text-ink border-low/40',
    icon: CheckCircle2,
    iconColor: 'text-low',
  },
  warning: {
    box: 'bg-soft text-ink border-mid/45',
    icon: AlertTriangle,
    iconColor: 'text-mid',
  },
  error: {
    box: 'bg-soft text-ink border-high/50',
    icon: AlertCircle,
    iconColor: 'text-high',
  },
};

export function Alert({ type = 'info', title, children, className = '' }) {
  const cfg = ALERT_STYLES[type] || ALERT_STYLES.info;
  const Icon = cfg.icon;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`p-4 rounded-card border flex items-start gap-3 ${cfg.box} ${className}`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <h4 className="font-bold text-[15px] mb-0.5 text-ink">{title}</h4>}
        <div className="text-[15px] leading-relaxed text-ink/90">{children}</div>
      </div>
    </div>
  );
}
