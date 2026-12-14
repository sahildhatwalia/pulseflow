import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const MODAL_SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  className = '',
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0e1b1d]/65 transition-opacity"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${MODAL_SIZES[size] || MODAL_SIZES.md} bg-surface border border-line rounded-card overflow-hidden flex flex-col max-h-[90vh] ${className}`}
      >
        {(title || onClose) && (
          <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3">
            <div>
              {title && (
                <h2 id="modal-title" className="text-[18px] font-bold text-ink tracking-tight">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-[14px] text-muted mt-0.5">{description}</p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-control text-muted hover:text-ink hover:bg-soft transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-line bg-bg flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  side = 'right',
  children,
  footer,
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const isLeft = side === 'left';

  return (
    <div
      className={`fixed inset-0 z-50 flex ${isLeft ? 'justify-start' : 'justify-end'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'drawer-title' : undefined}
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0e1b1d]/65"
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full max-w-md bg-surface ${
          isLeft ? 'border-r' : 'border-l'
        } border-line flex flex-col h-full`}
      >
        {(title || onClose) && (
          <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3">
            <div>
              {title && (
                <h2 id="drawer-title" className="text-[18px] font-bold text-ink">
                  {title}
                </h2>
              )}
              {description && <p className="text-[14px] text-muted mt-0.5">{description}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="p-1.5 rounded-control text-muted hover:text-ink hover:bg-soft cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-line bg-bg flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
