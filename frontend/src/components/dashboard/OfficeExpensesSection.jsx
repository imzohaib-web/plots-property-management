import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { DashboardPanel } from './DashboardPanel';
import { SectionError } from '../common/SectionError';
import { formatPKR, formatPKRCompact } from '../../utils/formatters';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function SparklineTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs shadow-[var(--pd-shadow-subtle)]">
      <p className="font-semibold text-[var(--pd-text-primary)]">{item.label}</p>
      <p className="mt-0.5 font-medium text-[var(--pd-negative)] tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-[var(--pd-text-muted)] tabular-nums">
        {item.count} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function OfficeExpensesSection({
  monthlyChart = [],
  byCategory = [],
  loading,
  error,
  onRetry,
}) {
  const hasData = monthlyChart.length > 0 || byCategory.length > 0;
  const topCategories = byCategory.slice(0, 3);
  const maxCategoryAmount = topCategories.reduce(
    (max, item) => Math.max(max, item.totalAmount || 0),
    0
  );
  const latestMonth =
    monthlyChart.length > 0 ? monthlyChart[monthlyChart.length - 1] : null;
  const reduceMotion = prefersReducedMotion();

  if (loading && !hasData) {
    return (
      <DashboardPanel title="Office expenses" subtitle="Monthly trend and top categories">
        <div
          className="h-28 animate-pulse motion-reduce:animate-none rounded-[var(--pd-radius-lg)] bg-[var(--pd-bg-subtle)]"
          aria-busy="true"
          aria-label="Loading office expenses"
        />
      </DashboardPanel>
    );
  }

  if (error && !hasData) {
    return (
      <DashboardPanel title="Office expenses">
        <SectionError
          title="Could not load office expenses"
          message={error}
          onRetry={onRetry}
        />
      </DashboardPanel>
    );
  }

  if (!hasData) {
    return (
      <section
        aria-label="Office expenses"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-5 py-3.5"
      >
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--pd-text-primary)]">
            Office expenses
          </h2>
          <span className="text-[var(--pd-text-muted)]">
            No recorded expenses yet.
          </span>
        </div>

        <Link
          to="/expenses"
          className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add first expense</span>
        </Link>
      </section>
    );
  }

  return (
    <DashboardPanel
      title="Office expenses"
      subtitle="Monthly trend and top 3 spending categories (PKR)"
      action={
        <Link
          to="/expenses"
          className="text-xs font-medium text-[var(--pd-accent-primary)] transition hover:text-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2 rounded-[var(--pd-radius-sm)]"
        >
          Manage expenses
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Trend Sparkline */}
        <figure className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <figcaption className="text-xs font-medium text-[var(--pd-text-muted)]">
              Monthly trend
            </figcaption>
            {latestMonth && (
              <p
                className="text-xs text-[var(--pd-text-secondary)] tabular-nums"
                title={formatPKR(latestMonth.totalAmount)}
              >
                {latestMonth.label}:{' '}
                <span className="font-display text-sm font-semibold text-[var(--pd-text-primary)]">
                  {formatPKRCompact(latestMonth.totalAmount)}
                </span>
              </p>
            )}
          </div>

          {monthlyChart.length > 0 ? (
            <>
              <div
                className="mt-3 h-32 w-full"
                role="img"
                aria-label={`Monthly office expense trend across ${monthlyChart.length} periods`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={monthlyChart}
                    margin={{ top: 6, right: 6, left: 6, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="label"
                      tick={{
                        fontSize: 11,
                        fill: 'var(--pd-chart-axis)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<SparklineTooltip />}
                      cursor={{ stroke: 'var(--pd-border-strong)' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="totalAmount"
                      stroke="var(--pd-negative)"
                      strokeWidth={2}
                      fill="var(--pd-negative-bg)"
                      fillOpacity={0.7}
                      isAnimationActive={!reduceMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <table className="sr-only">
                <caption>Monthly office expenses in PKR</caption>
                <thead>
                  <tr>
                    <th scope="col">Month</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Entries</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyChart.map((item) => (
                    <tr key={item.label}>
                      <td>{item.label}</td>
                      <td>{formatPKR(item.totalAmount)}</td>
                      <td>{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="mt-4 text-xs text-[var(--pd-text-muted)]">
              No monthly trend data yet.
            </p>
          )}
        </figure>

        {/* Top 3 Categories */}
        <div className="lg:col-span-5 lg:border-l lg:border-[var(--pd-border)] lg:pl-6">
          <p className="text-xs font-medium text-[var(--pd-text-muted)]">
            Top categories
          </p>

          {topCategories.length > 0 ? (
            <ul className="mt-3 divide-y divide-[var(--pd-border)]">
              {topCategories.map((item) => {
                const widthPct =
                  maxCategoryAmount > 0
                    ? Math.round((item.totalAmount / maxCategoryAmount) * 100)
                    : 0;

                return (
                  <li key={item.category} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--pd-text-primary)]">
                        {item.category}
                      </span>
                      <span
                        className="font-semibold text-[var(--pd-text-primary)] tabular-nums"
                        title={formatPKR(item.totalAmount)}
                      >
                        {formatPKRCompact(item.totalAmount)}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pd-negative-bg)]"
                      aria-hidden="true"
                    >
                      <motion.div
                        className="h-full rounded-full bg-[var(--pd-negative)]"
                        initial={{ width: 0 }}
                        animate={{ width: `${widthPct}%` }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-xs text-[var(--pd-text-muted)]">
              No category breakdown yet.
            </p>
          )}
        </div>
      </div>
    </DashboardPanel>
  );
}
