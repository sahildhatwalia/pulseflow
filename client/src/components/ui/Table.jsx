import React from 'react';

export function Table({ className = '', children, ...props }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={`w-full text-left border-collapse text-xs sm:text-sm ${className}`} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className = '', children, ...props }) {
  return (
    <thead
      className={`bg-slate-50 dark:bg-slate-950/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 ${className}`}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({ className = '', children, ...props }) {
  return (
    <tbody
      className={`divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300 ${className}`}
      {...props}
    >
      {children}
    </tbody>
  );
}

export function TableRow({ className = '', children, ...props }) {
  return (
    <tr
      className={`transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40 ${className}`}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({ className = '', align = 'left', children, ...props }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <th scope="col" className={`px-4 py-3 font-semibold whitespace-nowrap ${alignClass} ${className}`} {...props}>
      {children}
    </th>
  );
}

export function TableCell({ className = '', align = 'left', mono = false, children, ...props }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <td
      className={`px-4 py-3 align-middle ${alignClass} ${mono ? 'font-mono tabular-nums' : ''} ${className}`}
      {...props}
    >
      {children}
    </td>
  );
}

