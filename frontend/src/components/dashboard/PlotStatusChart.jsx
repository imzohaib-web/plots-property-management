import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber } from '../../utils/formatters';

const STATUS_TOKENS = {
  Available: 'var(--pd-status-available)',
  Reserved: 'var(--pd-status-reserved)',
  Sold: 'var(--pd-status-sold)',
  Unavailable: 'var(--pd-status-unavailable)',
};

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs shadow-[var(--pd-shadow-subtle)]">
      <p className="font-semibold text-[var(--pd-text-primary)]">{item.name}</p>
      <p className="mt-0.5 text-[var(--pd-text-secondary)] tabular-nums">
        {formatNumber(item.value)} plots
      </p>
    </div>
  );
}

export function PlotStatusChart({ data = [], loading, error, onRetry }) {
  const total = data.reduce((sum, item) => sum + (item.count || 0), 0);
  const reduceMotion = prefersReducedMotion();

  return (
    <DashboardPanel
      title="Plot Status Distribution"
      subtitle="Inventory breakdown by current status"
    >
      {loading && data.length === 0 ? (
        <div
          className="flex h-64 items-center justify-center"
          aria-busy="true"
          aria-label="Loading plot status chart"
        >
          <div className="h-40 w-40 animate-pulse motion-reduce:animate-none rounded-full border-[18px] border-[var(--pd-bg-subtle)]" />
        </div>
      ) : error && data.length === 0 ? (
        <SectionError
          title="Could not load plot status"
          message={error}
          onRetry={onRetry}
          className="h-64"
        />
      ) : data.length === 0 || total === 0 ? (
        <EmptyState
          icon={PieChartIcon}
          title="No plot status data"
          description="Plot status distribution will appear once plots are added."
          className="h-64"
        />
      ) : (
        <figure className="flex flex-col items-center gap-6 sm:flex-row">
          <div
            className="relative h-56 w-full shrink-0 sm:w-52"
            role="img"
            aria-label={`Plot status donut chart showing ${formatNumber(total)} total plots`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={2}
                  strokeWidth={0}
                  isAnimationActive={!reduceMotion}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={
                        STATUS_TOKENS[entry.status] ||
                        'var(--pd-status-unavailable)'
                      }
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-semibold text-[var(--pd-text-primary)] tabular-nums">
                {formatNumber(total)}
              </span>
              <span className="text-[11px] font-medium text-[var(--pd-text-muted)]">
                Total Plots
              </span>
            </div>
          </div>

          <figcaption className="w-full flex-1 divide-y divide-[var(--pd-border)] border-y border-[var(--pd-border)]">
            {data.map((entry) => {
              const pct =
                total > 0 ? Math.round((entry.count / total) * 100) : 0;
              return (
                <div
                  key={entry.status}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          STATUS_TOKENS[entry.status] ||
                          'var(--pd-status-unavailable)',
                      }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-[var(--pd-text-secondary)]">
                      {entry.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-semibold text-[var(--pd-text-primary)]">
                      {formatNumber(entry.count)}
                    </span>
                    <span className="w-9 text-right text-[var(--pd-text-muted)]">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </figcaption>
        </figure>
      )}
    </DashboardPanel>
  );
}
