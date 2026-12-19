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
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber } from '../../utils/formatters';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.projectName}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        {formatNumber(item.count)} plots
      </p>
    </div>
  );
}

export function ProjectInventoryChart({ data = [], loading, error, onRetry }) {
  const chartData = data.slice(0, 8);

  return (
    <Card
      title="Project-wise Inventory"
      subtitle="Total plot count across projects"
    >
      {loading && data.length === 0 ? (
        <div className="h-64 space-y-3 py-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-7 animate-pulse rounded bg-slate-100" />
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
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="projectName"
                width={120}
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) =>
                  val.length > 16 ? `${val.slice(0, 15)}…` : val
                }
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
              <Bar
                dataKey="count"
                fill="#4F46E5"
                radius={[0, 4, 4, 0]}
                barSize={20}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
