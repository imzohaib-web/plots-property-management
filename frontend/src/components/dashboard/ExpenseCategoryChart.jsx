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
import { Receipt } from 'lucide-react';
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
      <p className="font-semibold text-[var(--pd-text-primary)]">
        {item.category}
      </p>
      <p className="mt-0.5 font-medium text-[var(--pd-status-sold)] tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-[var(--pd-text-muted)] tabular-nums">
        {item.count} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function ExpenseCategoryChart({ data = [], loading, error, onRetry }) {
  const chartData = data.slice(0, 8);
  const reduceMotion = prefersReducedMotion();

  return (
    <DashboardPanel
      title="Expense Category Breakdown"
      subtitle="Top spending categories (PKR)"
    >
      {loading && data.length === 0 ? (
        <div
          className="h-64 space-y-3 py-2"
          aria-busy="true"
          aria-label="Loading expense category chart"
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-7 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]"
            />
          ))}
        </div>
      ) : error && chartData.length === 0 ? (
        <SectionError
          title="Could not load expense categories"
          message={error}
          onRetry={onRetry}
          className="h-64"
        />
      ) : chartData.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No expense categories"
          description="Category spending breakdown will appear once expenses are logged."
          className="h-64"
        />
      ) : (
        <figure>
          <div
            className="h-64 w-full"
            role="img"
            aria-label={`Horizontal bar chart of top ${chartData.length} expense categories in PKR`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="var(--pd-chart-grid)"
                />
                <XAxis
                  type="number"
                  tick={{
                    fontSize: 11,
                    fill: 'var(--pd-chart-axis)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                  axisLine={{ stroke: 'var(--pd-chart-grid)' }}
                  tickLine={false}
                  tickFormatter={formatChartAxisPKR}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={116}
                  tick={{ fontSize: 11, fill: 'var(--pd-text-secondary)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) =>
                    val.length > 15 ? `${val.slice(0, 14)}…` : val
                  }
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: 'var(--pd-chart-cursor)' }}
                />
                <Bar
                  dataKey="totalAmount"
                  fill="var(--pd-chart-bar-secondary)"
                  radius={[0, 3, 3, 0]}
                  barSize={18}
                  isAnimationActive={!reduceMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>Expense category breakdown in PKR</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Amount</th>
                <th scope="col">Entries</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((item) => (
                <tr key={item.category}>
                  <td>{item.category}</td>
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
