import React from 'react';

const PILL_STYLES = {
  Reserved:
    'rounded-full bg-[var(--pd-warning-bg)] px-2.5 py-0.5 text-[var(--pd-warning-text)] ring-1 ring-inset ring-[var(--pd-warning-border)]',
  Sold:
    'rounded-full bg-[var(--pd-text-primary)] px-2.5 py-0.5 text-[var(--pd-bg-surface)]',
  Unavailable:
    'rounded-full bg-[var(--pd-bg-subtle)] px-2.5 py-0.5 text-[var(--pd-text-muted)] ring-1 ring-inset ring-[var(--pd-border)]',
};

export function StatusBadge({ status }) {
  if (status === 'Available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pd-accent-primary)]">
        <span
          className="h-1.5 w-1.5 rounded-full bg-[var(--pd-accent-primary)]"
          aria-hidden="true"
        />
        Available
      </span>
    );
  }

  const style = PILL_STYLES[status] || PILL_STYLES.Unavailable;

  return (
    <span className={`inline-flex items-center text-xs font-medium ${style}`}>
      {status || 'Unknown'}
    </span>
  );
}
