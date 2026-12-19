import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatChartAxisPKR, formatPKR } from '../../utils/formatters';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function CustomTooltip({ active, payload }) {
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

export function MonthlyExpensesChart({ data = [], loading, error, onRetry }) {
  const reduceMotion = prefersReducedMotion();

  return (
    <DashboardPanel
      title="Monthly Expenses"
      subtitle="Recorded office expenses over time (PKR)"
    >
      {loading && data.length === 0 ? (
        <div
          className="flex h-64 items-end gap-3 pt-6"
          aria-busy="true"
          aria-label="Loading monthly expenses chart"
        >
          {[45, 70, 55, 85, 60, 75].map((h, i) => (
            <div
              key={i}
              className="flex-1 animate-pulse motion-reduce:animate-none rounded-t bg-[var(--pd-bg-subtle)]"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      ) : error && data.length === 0 ? (
        <SectionError
          title="Could not load monthly expenses"
          message={error}
          onRetry={onRetry}
          className="h-64"
        />
      ) : data.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No monthly expense history"
          description="Monthly expense trends will appear once expenses are recorded."
          className="h-64"
        />
      ) : (
        <figure>
          <div
            className="h-64 w-full"
            role="img"
            aria-label={`Vertical bar chart of monthly office expenses across ${data.length} periods`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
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
                  width={54}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: 'var(--pd-chart-cursor)' }}
                />
                <Bar
                  dataKey="totalAmount"
                  fill="var(--pd-chart-bar-expense)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={38}
                  isAnimationActive={!reduceMotion}
                />
              </BarChart>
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
              {data.map((item) => (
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
    </DashboardPanel>
  );
}
