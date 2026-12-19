import React from 'react';
import {
  CalendarDays,
  ClipboardList,
  PieChart,
  Receipt,
} from 'lucide-react';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';
import { SectionError } from '../common/SectionError';

function KpiSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="mt-4 h-7 w-28 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconTone = 'slate',
  valueTitle,
}) {
  const toneClasses = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            toneClasses[iconTone] || toneClasses.slate
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <p
        className="mt-3 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums"
        title={valueTitle}
      >
        {value}
      </p>

      {subtext && (
        <p
          className="mt-1.5 truncate text-xs text-slate-500 tabular-nums"
          title={typeof subtext === 'string' ? subtext : undefined}
        >
          {subtext}
        </p>
      )}
    </div>
  );
}

/**
 * Summary KPI cards backed by GET /api/expenses/summary.
 */
export function ExpenseSummaryCards({ summary, loading, error, onRetry }) {
  if (loading && !summary) {
    return <KpiSkeleton />;
  }

  if (!summary) {
    return (
      <SectionError
        title="Could not load expense summary"
        message={error || 'The server returned no expense summary data.'}
        onRetry={onRetry}
      />
    );
  }

  const totalExpenses = summary.totalExpenses ?? 0;
  const totalCount = summary.totalCount ?? 0;

  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  const currentMonthEntry = (summary.byMonth || []).find(
    (entry) => entry.year === currentYear && entry.month === currentMonth
  );
  const currentMonthExpenses = currentMonthEntry?.totalAmount ?? 0;
  const currentMonthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(currentYear, currentMonth - 1, 1)));

  const topCategory = (summary.byCategory || [])[0] || null;

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-700 sm:flex-row sm:items-center"
        >
          <span>
            <span className="font-medium">Could not refresh expense summary:</span>{' '}
            {error}
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="self-start rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1 sm:self-auto"
            >
              Retry
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Expenses"
          value={formatPKRCompact(totalExpenses)}
          valueTitle={formatPKR(totalExpenses)}
          subtext={`Exact: ${formatPKR(totalExpenses)}`}
          icon={Receipt}
          iconTone="indigo"
        />
        <StatCard
          label="Number of Expense Records"
          value={formatNumber(totalCount)}
          valueTitle={`${formatNumber(totalCount)} ${
            totalCount === 1 ? 'record' : 'records'
          }`}
          subtext={`${formatNumber(totalCount)} ${
            totalCount === 1 ? 'expense entry recorded' : 'expense entries recorded'
          }`}
          icon={ClipboardList}
          iconTone="slate"
        />
        <StatCard
          label="Current Month Expenses"
          value={formatPKRCompact(currentMonthExpenses)}
          valueTitle={formatPKR(currentMonthExpenses)}
          subtext={`${currentMonthLabel} · Exact: ${formatPKR(currentMonthExpenses)}`}
          icon={CalendarDays}
          iconTone="rose"
        />
        <StatCard
          label="Highest Expense Category"
          value={topCategory ? topCategory.category : 'No data'}
          valueTitle={topCategory ? topCategory.category : 'No category spending yet'}
          subtext={
            topCategory
              ? `${formatPKR(topCategory.totalAmount)} · ${formatNumber(
                  topCategory.count
                )} ${topCategory.count === 1 ? 'entry' : 'entries'}`
              : 'Record an expense to see the top category'
          }
          icon={PieChart}
          iconTone="amber"
        />
      </div>
    </div>
  );
}
