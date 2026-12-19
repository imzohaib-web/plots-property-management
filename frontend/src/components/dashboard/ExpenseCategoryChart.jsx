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
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatChartAxisPKR, formatPKR } from '../../utils/formatters';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.category}</p>
      <p className="mt-0.5 font-medium text-indigo-600 tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-slate-500 tabular-nums">
        {item.count} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function ExpenseCategoryChart({ data = [], loading, error, onRetry }) {
  const chartData = data.slice(0, 8);

  return (
    <Card
      title="Expense Category Breakdown"
      subtitle="Top spending categories (PKR)"
    >
      {loading && data.length === 0 ? (
        <div className="h-64 space-y-3 py-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-7 animate-pulse rounded bg-slate-100" />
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
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
                tickFormatter={formatChartAxisPKR}
              />
              <YAxis
                type="category"
                dataKey="category"
                width={116}
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) =>
                  val.length > 15 ? `${val.slice(0, 14)}…` : val
                }
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
              <Bar
                dataKey="totalAmount"
                fill="#6366F1"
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
