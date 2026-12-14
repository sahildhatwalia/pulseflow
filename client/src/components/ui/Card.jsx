import React from 'react';

export function Card({ children, className = '', padding = 'p-5', ...props }) {
  return (
    <div
      className={`rounded-card border border-line bg-surface text-ink ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`flex items-start justify-between gap-3 mb-4 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={`text-[18px] font-bold text-ink tracking-tight ${className}`}>{children}</h3>;
}

export function CardDescription({ children, className = '' }) {
  return <p className={`text-[15px] text-muted mt-0.5 ${className}`}>{children}</p>;
}

export function CardContent({ children, className = '' }) {
  return <div className={className}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`mt-4 pt-3 border-t border-line flex items-center justify-between gap-2 ${className}`}>{children}</div>;
}
