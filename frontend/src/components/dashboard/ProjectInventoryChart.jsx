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
import { BarChart3 } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber } from '../../utils/formatters';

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
        {item.projectName}
      </p>
      <p className="mt-0.5 text-[var(--pd-text-secondary)] tabular-nums">
        {formatNumber(item.count)} plots
      </p>
    </div>
  );
}

export function ProjectInventoryChart({ data = [], loading, error, onRetry }) {
  const chartData = data.slice(0, 8);
  const reduceMotion = prefersReducedMotion();

  return (
    <DashboardPanel
      title="Project-wise Inventory"
      subtitle="Total plot count across top projects"
    >
      {loading && data.length === 0 ? (
        <div
          className="h-64 space-y-3 py-2"
          aria-busy="true"
          aria-label="Loading project inventory chart"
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
          title="Could not load project inventory"
          message={error}
          onRetry={onRetry}
          className="h-64"
        />
      ) : chartData.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No project inventory"
          description="Project-wise plot counts will appear once plots are assigned."
          className="h-64"
        />
      ) : (
        <figure>
          <div
            className="h-64 w-full"
            role="img"
            aria-label={`Horizontal bar chart showing plot counts across ${chartData.length} projects`}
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
                  allowDecimals={false}
                  tick={{
                    fontSize: 11,
                    fill: 'var(--pd-chart-axis)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                  axisLine={{ stroke: 'var(--pd-chart-grid)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="projectName"
                  width={124}
                  tick={{ fontSize: 11, fill: 'var(--pd-text-secondary)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) =>
                    val.length > 16 ? `${val.slice(0, 15)}…` : val
                  }
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: 'var(--pd-chart-cursor)' }}
                />
                <Bar
                  dataKey="count"
                  fill="var(--pd-chart-bar-primary)"
                  radius={[0, 3, 3, 0]}
                  barSize={18}
                  isAnimationActive={!reduceMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <table className="sr-only">
            <caption>Project-wise plot counts</caption>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Plots</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((item) => (
                <tr key={item.projectName}>
                  <td>{item.projectName}</td>
                  <td>{formatNumber(item.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      )}
    </DashboardPanel>
  );
}
