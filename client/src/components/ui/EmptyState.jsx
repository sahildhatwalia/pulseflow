import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 bg-surface border border-line rounded-card ${className}`}
    >
      <div className="w-12 h-12 rounded-card bg-soft text-primary flex items-center justify-center mb-3 border border-line">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="text-[18px] font-bold text-ink">{title}</h3>
      {description && (
        <p className="text-[15px] text-muted mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
