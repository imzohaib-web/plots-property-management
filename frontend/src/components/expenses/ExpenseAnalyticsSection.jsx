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
import { Receipt, TrendingUp, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '../../constants/expenseOptions';
import {
  formatChartAxisPKR,
  formatNumber,
  formatPKR,
} from '../../utils/formatters';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';

const labelClass = 'mb-1.5 block text-[11px] font-medium text-slate-600';
const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

function CategoryTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.category}</p>
      <p className="mt-0.5 font-medium text-indigo-600 tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-slate-500 tabular-nums">
        {formatNumber(item.count)} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

function MonthTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{item.label}</p>
      <p className="mt-0.5 font-medium text-sky-600 tabular-nums">
        {formatPKR(item.totalAmount)}
      </p>
      <p className="text-slate-500 tabular-nums">
        {formatNumber(item.count)} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

function AnalyticsSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3"
          >
            <div className="h-2.5 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-5 w-32 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index}>
            <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-1.5 h-2.5 w-44 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-64 w-full animate-pulse rounded-lg bg-slate-100" />
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">
        Loading expense analytics…
      </span>
    </div>
  );
}

/**
 * Expense analytics backed by GET /api/dashboard/expenses with category and
 * date-range filtering, total/count KPIs, category breakdown, and monthly trend.
 */
export function ExpenseAnalyticsSection({
  filters,
  onFilterChange,
  onClearFilters,
  data,
  loading,
  refreshing,
  error,
  onRetry,
}) {
  const hasFilters = Boolean(
    filters.category || filters.startDate || filters.endDate
  );
  const categoryData = data?.byCategory || [];
  const monthlyData = data?.monthlyChart || [];
  const categoryChartHeight = Math.max(240, categoryData.length * 26 + 32);

  return (
    <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
      {refreshing && (
        <div
          className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-indigo-100"
          aria-hidden="true"
        >
          <div className="h-full w-1/3 animate-pulse bg-indigo-500" />
        </div>
      )}

      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Expense Analytics</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Analyze recorded office spending by date range and category.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {refreshing && (
            <span className="text-[11px] text-slate-400">Updating analytics...</span>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="border-b border-slate-100 bg-slate-50/40 px-5 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="analytics-category" className={labelClass}>
              Category
            </label>
            <select
              id="analytics-category"
              value={filters.category}
              onChange={(event) => onFilterChange('category', event.target.value)}
              className={inputClass}
            >
              <option value="">All categories</option>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="analytics-start-date" className={labelClass}>
              Start date
            </label>
            <input
              id="analytics-start-date"
              type="date"
              value={filters.startDate}
              onChange={(event) => onFilterChange('startDate', event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="analytics-end-date" className={labelClass}>
              End date
            </label>
            <input
              id="analytics-end-date"
              type="date"
              value={filters.endDate}
              onChange={(event) => onFilterChange('endDate', event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="p-5">
        {loading && !data ? (
          <AnalyticsSkeleton />
        ) : error ? (
          <SectionError
            title="Could not load expense analytics"
            message={error}
            onRetry={onRetry}
          />
        ) : data ? (
          <>
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Total Expenses
                </p>
                <p className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatPKR(data.totalExpenses)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Expense Records
                </p>
                <p className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatNumber(data.totalCount)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-slate-700">
                  Spending by Category
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Total amount per category (PKR)
                </p>

                {categoryData.length === 0 ? (
                  <EmptyState
                    icon={Receipt}
                    title="No category spending"
                    description={
                      hasFilters
                        ? 'No expenses match the selected analytics filters.'
                        : 'Category spending will appear once expenses are recorded.'
                    }
                    className="h-64"
                  />
                ) : (
                  <div style={{ height: categoryChartHeight }} className="mt-3 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryData}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          horizontal={false}
                          stroke="#E2E8F0"
                        />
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
                          width={112}
                          tick={{ fontSize: 11, fill: '#334155' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(value) => {
                            const text = String(value);
                            return text.length > 15 ? `${text.slice(0, 14)}…` : text;
                          }}
                        />
                        <Tooltip
                          content={<CategoryTooltip />}
                          cursor={{ fill: '#F8FAFC' }}
                        />
                        <Bar
                          dataKey="totalAmount"
                          fill="#6366F1"
                          radius={[0, 4, 4, 0]}
                          barSize={16}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-slate-700">
                  Monthly Expense Trend
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Recorded office expenses over time (PKR)
                </p>

                {monthlyData.length === 0 ? (
                  <EmptyState
                    icon={TrendingUp}
                    title="No monthly expense trend"
                    description={
                      hasFilters
                        ? 'No expenses match the selected analytics filters.'
                        : 'Monthly trends will appear once expenses are recorded.'
                    }
                    className="h-64"
                  />
                ) : (
                  <div className="mt-3 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={monthlyData}
                        margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#E2E8F0"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={{ stroke: '#E2E8F0' }}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#64748B' }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={formatChartAxisPKR}
                          width={52}
                        />
                        <Tooltip
                          content={<MonthTooltip />}
                          cursor={{ fill: '#F8FAFC' }}
                        />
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
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
