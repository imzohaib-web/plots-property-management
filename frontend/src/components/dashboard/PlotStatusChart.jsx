import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber } from '../../utils/formatters';

const STATUS_COLORS = {
  Available: '#059669',
  Reserved: '#D97706',
  Sold: '#4F46E5',
  Unavailable: '#94A3B8',
};

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.name}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        {formatNumber(item.value)} plots
      </p>
    </div>
  );
}

export function PlotStatusChart({ data = [], loading, error, onRetry }) {
  const total = data.reduce((sum, item) => sum + (item.count || 0), 0);

  return (
    <Card
      title="Plot Status Distribution"
      subtitle="Inventory breakdown by current status"
    >
      {loading && data.length === 0 ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-40 w-40 animate-pulse rounded-full border-[18px] border-slate-100" />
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
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-56 w-full sm:w-56 shrink-0">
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
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || '#64748B'}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                {formatNumber(total)}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Total Plots
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            {data.map((entry) => {
              const pct = total > 0 ? Math.round((entry.count / total) * 100) : 0;
              return (
                <div
                  key={entry.status}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: STATUS_COLORS[entry.status] || '#64748B',
                      }}
                    />
                    <span className="font-medium text-slate-700">
                      {entry.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {formatNumber(entry.count)}
                    </span>
                    <span className="w-9 text-right text-slate-400">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
