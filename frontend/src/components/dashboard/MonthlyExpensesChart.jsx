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
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatChartAxisPKR, formatPKR } from '../../utils/formatters';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.label}</p>
      <p className="mt-0.5 font-medium text-indigo-600 tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-slate-500 tabular-nums">
        {item.count} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function MonthlyExpensesChart({ data = [], loading, error, onRetry }) {
  return (
    <Card
      title="Monthly Expenses"
      subtitle="Recorded office expenses over time (PKR)"
    >
      {loading && data.length === 0 ? (
        <div className="flex h-64 items-end gap-3 pt-6">
          {[45, 70, 55, 85, 60, 75].map((h, i) => (
            <div
              key={i}
              className="flex-1 animate-pulse rounded-t bg-slate-100"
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
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatChartAxisPKR}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
              <Bar
                dataKey="totalAmount"
                fill="#0EA5E9"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
