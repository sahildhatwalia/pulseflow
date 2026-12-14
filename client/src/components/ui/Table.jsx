import React from 'react';

export function Table({ className = '', children, ...props }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={`w-full text-left border-collapse text-[15px] ${className}`} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className = '', children, ...props }) {
  return (
    <thead
      className={`bg-bg text-[13px] font-bold uppercase tracking-wider text-muted border-b border-line ${className}`}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({ className = '', children, ...props }) {
  return (
    <tbody className={`divide-y divide-line text-ink ${className}`} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({ className = '', children, ...props }) {
  return (
    <tr className={`transition-colors hover:bg-soft/45 ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function TableHead({ className = '', align = 'left', children, ...props }) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <th scope="col" className={`px-4 py-3 font-bold whitespace-nowrap ${alignClass} ${className}`} {...props}>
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
