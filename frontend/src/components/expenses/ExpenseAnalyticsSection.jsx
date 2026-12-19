import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Receipt, TrendingUp } from 'lucide-react';
import {
  formatChartAxisPKR,
  formatNumber,
  formatPKR,
  formatPKRCompact,
} from '../../utils/formatters';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function MonthTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs shadow-[var(--pd-shadow-subtle)]">
      <p className="font-semibold text-[var(--pd-text-primary)]">{item.label}</p>
      <p className="mt-0.5 font-medium text-[var(--pd-negative)] tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-[var(--pd-text-muted)] tabular-nums">
        {formatNumber(item.count)} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      aria-busy="true"
      aria-label="Loading expense insights"
    >
      {Array.from({ length: 2 }).map((_, index) => (
        <div
          key={index}
          className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-5"
        >
          <div className="h-3.5 w-36 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          <div className="mt-1.5 h-2.5 w-48 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          <div className="mt-4 h-56 w-full animate-pulse motion-reduce:animate-none rounded-[var(--pd-radius-lg)] bg-[var(--pd-bg-subtle)]" />
        </div>
      ))}
    </div>
  );
}

export function ExpenseAnalyticsSection({
  data,
  loading,
  error,
  onRetry,
}) {
  if (loading && !data) {
    return <AnalyticsSkeleton />;
  }

  if (error) {
    return (
      <SectionError
        title="Could not load expense insights"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (!data) return null;

  const categoryData = data.byCategory || [];
  const monthlyData = data.monthlyChart || [];
  const maxCategoryAmount = categoryData.reduce(
    (max, item) => Math.max(max, item.totalAmount || 0),
    0
  );
  const reduceMotion = prefersReducedMotion();

  return (
    <section
      aria-label="Expense insights"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Card 1: Category Breakdown (Horizontal Bars with Amounts) */}
      <div className="flex h-full flex-col rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--pd-text-primary)]">
            Category breakdown
          </h2>
          <p className="mt-0.5 text-xs text-[var(--pd-text-muted)]">
            Spending distribution across categories (PKR)
          </p>
        </div>

        <div className="flex-1">
          {categoryData.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No category spending"
              description="No expenses match the selected period."
              className="h-56"
            />
          ) : (
            <ul className="space-y-3">
              {categoryData.slice(0, 8).map((item) => {
                const widthPct =
                  maxCategoryAmount > 0
                    ? Math.round((item.totalAmount / maxCategoryAmount) * 100)
                    : 0;

                return (
                  <li key={item.category} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--pd-text-primary)]">
                        {item.category}
                      </span>
                      <span
                        className="shrink-0 font-semibold text-[var(--pd-text-primary)] tabular-nums"
                        title={formatPKR(item.totalAmount)}
                      >
                        {formatPKRCompact(item.totalAmount)}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pd-negative-bg)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-[var(--pd-negative)]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Card 2: Monthly Trend Line */}
      <div className="flex h-full flex-col rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--pd-text-primary)]">
            Monthly trend
          </h2>
          <p className="mt-0.5 text-xs text-[var(--pd-text-muted)]">
            Recorded office spending over time (PKR)
          </p>
        </div>

        <div className="flex-1">
          {monthlyData.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No monthly trend"
              description="No monthly spending data for the selected period."
              className="h-56"
            />
          ) : (
            <figure className="h-full">
              <div
                className="h-56 w-full"
                role="img"
                aria-label={`Monthly expense trend line across ${monthlyData.length} periods`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={monthlyData}
                    margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--pd-chart-grid)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{
                        fontSize: 11,
                        fill: 'var(--pd-chart-axis)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      axisLine={{ stroke: 'var(--pd-chart-grid)' }}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{
                        fontSize: 11,
                        fill: 'var(--pd-chart-axis)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={formatChartAxisPKR}
                      width={52}
                    />
                    <Tooltip
                      content={<MonthTooltip />}
                      cursor={{ stroke: 'var(--pd-border-strong)' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="totalAmount"
                      stroke="var(--pd-negative)"
                      strokeWidth={2}
                      dot={{ r: 3, fill: 'var(--pd-negative)' }}
                      activeDot={{ r: 5, fill: 'var(--pd-negative)' }}
                      isAnimationActive={!reduceMotion}
                    />
                  </LineChart>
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
                  {monthlyData.map((item) => (
                    <tr key={item.label}>
                      <td>{item.label}</td>
                      <td>{formatPKR(item.totalAmount)}</td>
                      <td>{item.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
