import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext({
  toast: () => {},
  dismiss: () => {},
});

const TOAST_META = {
  success: {
    icon: CheckCircle2,
    border: 'border-low/50',
    iconColor: 'text-low',
  },
  error: {
    icon: AlertCircle,
    border: 'border-high/50',
    iconColor: 'text-high',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-mid/50',
    iconColor: 'text-mid',
  },
  info: {
    icon: Info,
    border: 'border-primary/40',
    iconColor: 'text-primary',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, type = 'info', duration = 4500 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, description, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const meta = TOAST_META[item.type] || TOAST_META.info;
          const Icon = meta.icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto bg-surface border ${meta.border} rounded-card p-4 flex items-start gap-3 transition-opacity`}
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${meta.iconColor}`} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                {item.title && <div className="text-[15px] font-bold text-ink">{item.title}</div>}
                {item.description && (
                  <div className="text-[14px] text-muted mt-0.5 leading-snug">
                    {item.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="text-muted hover:text-ink p-1 rounded-control cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
