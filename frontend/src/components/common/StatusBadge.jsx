import React from 'react';

const STATUS_STYLES = {
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Reserved: 'bg-amber-50 text-amber-700 ring-amber-200',
  Sold: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Unavailable: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const DOT_STYLES = {
  Available: 'bg-emerald-500',
  Reserved: 'bg-amber-500',
  Sold: 'bg-indigo-500',
  Unavailable: 'bg-slate-400',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Unavailable;
  const dot = DOT_STYLES[status] || DOT_STYLES.Unavailable;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {status || 'Unknown'}
    </span>
  );
}
