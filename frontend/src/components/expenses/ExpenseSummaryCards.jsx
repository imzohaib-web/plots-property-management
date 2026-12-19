import React from 'react';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';
import { SectionError } from '../common/SectionError';
import { getActivePeriodLabel } from './PeriodControl';

function splitCompactPKR(amount) {
  const formatted = formatPKRCompact(amount);
  const match = formatted.match(/^(-?PKR)\s+([^\s]+)(?:\s+(Cr|Lakh))?$/);
  if (!match) {
    return { prefix: '', value: formatted, unit: '' };
  }
  return {
    prefix: match[1],
    value: match[2],
    unit: match[3] || '',
  };
}

function SummarySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading expense summary">
      <div className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-6">
        <div className="h-3 w-36 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        <div className="mt-3 h-11 w-48 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      </div>
      <div className="grid grid-cols-1 divide-y divide-[var(--pd-border)] border-y border-[var(--pd-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="space-y-2 py-3.5 sm:px-5 sm:first:pl-0">
            <div className="h-3 w-24 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
            <div className="h-6 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function computePreviousMonthDelta(summary, startDate, endDate) {
  const byMonth = summary?.byMonth || [];
  if (byMonth.length === 0) return { label: '—', tooltip: 'No prior period data' };

  // When viewing This month or All time, compare latest month vs preceding month
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const prevMonthDate = new Date(Date.UTC(currentYear, currentMonth - 2, 1));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;

  const currEntry = byMonth.find(
    (m) => m.year === currentYear && m.month === currentMonth
  );
  const prevEntry = byMonth.find(
    (m) => m.year === prevYear && m.month === prevMonth
  );

  if (!startDate && !endDate) {
    if (!prevEntry || prevEntry.totalAmount <= 0) {
      return { label: '—', tooltip: 'No previous month spending to compare' };
    }
    const currVal = currEntry?.totalAmount ?? 0;
    const pct = Math.round(((currVal - prevEntry.totalAmount) / prevEntry.totalAmount) * 100);
    const sign = pct > 0 ? '+' : '';
    return {
      label: `${sign}${pct}%`,
      tooltip: `This month (${formatPKR(currVal)}) vs last month (${formatPKR(prevEntry.totalAmount)})`,
    };
  }

  if (prevEntry && prevEntry.totalAmount > 0 && currEntry) {
    const pct = Math.round(
      ((currEntry.totalAmount - prevEntry.totalAmount) / prevEntry.totalAmount) * 100
    );
    const sign = pct > 0 ? '+' : '';
    return {
      label: `${sign}${pct}%`,
      tooltip: `vs previous month (${formatPKR(prevEntry.totalAmount)})`,
    };
  }

  return { label: '—', tooltip: 'No previous period baseline available' };
}

export function ExpenseSummaryCards({
  analytics,
  summary,
  startDate = '',
  endDate = '',
  loading,
  error,
  onRetry,
}) {
  const activeData = analytics || summary;

  if (loading && !activeData) {
    return <SummarySkeleton />;
  }

  if (!activeData) {
    return (
      <SectionError
        title="Could not load expense summary"
        message={error || 'The server returned no expense summary data.'}
        onRetry={onRetry}
      />
    );
  }

  const totalExpenses = activeData.totalExpenses ?? 0;
  const totalCount = activeData.totalCount ?? 0;
  const topCategory = (activeData.byCategory || [])[0] || null;
  const periodLabel = getActivePeriodLabel(startDate, endDate);
  const heroParts = splitCompactPKR(totalExpenses);
  const delta = computePreviousMonthDelta(summary, startDate, endDate);

  return (
    <div className="space-y-4">
      {/* Hero Figure */}
      <section
        aria-label="Spent this period"
        className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--pd-text-muted)]">
            Spent this period
          </p>
          <span className="text-xs font-medium text-[var(--pd-text-secondary)]">
            {periodLabel}
          </span>
        </div>

        <div
          className="mt-2 flex items-baseline gap-2"
          title={`Exact: ${formatPKR(totalExpenses)}`}
        >
          {heroParts.prefix && (
            <span className="text-lg font-medium tracking-tight text-[var(--pd-text-muted)] sm:text-xl">
              {heroParts.prefix}
            </span>
          )}
          <span className="font-display text-4xl font-semibold tracking-tight text-[var(--pd-text-primary)] sm:text-5xl tabular-nums">
            {heroParts.value}
          </span>
          {heroParts.unit && (
            <span className="text-xl font-medium tracking-tight text-[var(--pd-text-muted)] sm:text-2xl">
              {heroParts.unit}
            </span>
          )}
        </div>
      </section>

      {/* Quiet Row of 3 Hairline-Separated Stats */}
      <section
        aria-label="Period summary details"
        className="grid grid-cols-1 divide-y divide-[var(--pd-border)] border-y border-[var(--pd-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
      >
        <div className="py-3.5 sm:px-5 sm:py-3 sm:first:pl-0">
          <p className="text-xs font-medium text-[var(--pd-text-muted)]">Records</p>
          <p className="font-display mt-1 text-2xl font-semibold tracking-tight text-[var(--pd-text-primary)] tabular-nums">
            {formatNumber(totalCount)}
          </p>
        </div>

        <div className="py-3.5 sm:px-5 sm:py-3">
          <p className="text-xs font-medium text-[var(--pd-text-muted)]">
            vs previous period
          </p>
          <p
            className="font-display mt-1 text-2xl font-semibold tracking-tight text-[var(--pd-text-primary)] tabular-nums"
            title={delta.tooltip}
          >
            {delta.label}
          </p>
        </div>

        <div className="py-3.5 sm:px-5 sm:py-3 sm:last:pr-0">
          <p className="text-xs font-medium text-[var(--pd-text-muted)]">
            Top category
          </p>
          <p
            className="font-display mt-1 truncate text-2xl font-semibold tracking-tight text-[var(--pd-text-primary)] tabular-nums"
            title={
              topCategory
                ? `${topCategory.category}: ${formatPKR(topCategory.totalAmount)}`
                : 'No expenses recorded'
            }
          >
            {topCategory ? topCategory.category : '—'}
          </p>
        </div>
      </section>
    </div>
  );
}
