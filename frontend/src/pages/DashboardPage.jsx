import React from 'react';
import { Info, RefreshCw } from 'lucide-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SummaryCards } from '../components/dashboard/SummaryCards';
import { PlotStatusChart } from '../components/dashboard/PlotStatusChart';
import { ProjectInventoryChart } from '../components/dashboard/ProjectInventoryChart';
import { MonthlyExpensesChart } from '../components/dashboard/MonthlyExpensesChart';
import { ExpenseCategoryChart } from '../components/dashboard/ExpenseCategoryChart';
import { ProjectOverviewTable } from '../components/dashboard/ProjectOverviewTable';
import { RecentActivityFeed } from '../components/dashboard/RecentActivityFeed';

export function DashboardPage() {
  const {
    overview,
    inventory,
    expenses,
    recentActivity,
    loading,
    refreshing,
    error,
    sectionErrors,
    lastUpdated,
    refresh,
  } = useDashboardData();

  const completeness = overview?.inventoryCompleteness;
  const hasCompletenessNotice =
    completeness &&
    (completeness.plotsWithUnknownProject > 0 ||
      completeness.plotsWithMissingPrice > 0);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs text-slate-500">
            Live portfolio inventory, valuation, and office expense overview
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-slate-400 tabular-nums">
              Updated{' '}
              {lastUpdated.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
          <button
            type="button"
            onClick={refresh}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-card transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${
                refreshing ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* API Error */}
      {error && (
        <ErrorBanner
          title="Could not load dashboard metrics"
          message={error}
          onRetry={refresh}
        />
      )}

      {/* Optional Inventory Completeness Notice */}
      {hasCompletenessNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p>
            Inventory completeness note:{' '}
            {completeness.plotsWithUnknownProject > 0 && (
              <span className="font-medium">
                {completeness.plotsWithUnknownProject} plot(s) missing project assignment
              </span>
            )}
            {completeness.plotsWithUnknownProject > 0 &&
              completeness.plotsWithMissingPrice > 0 &&
              ' · '}
            {completeness.plotsWithMissingPrice > 0 && (
              <span className="font-medium">
                {completeness.plotsWithMissingPrice} plot(s) missing price
              </span>
            )}
            .
          </p>
        </div>
      )}

      {/* Summary KPI Cards */}
      <SummaryCards
        overview={overview}
        loading={loading}
        error={sectionErrors.overview}
        onRetry={refresh}
      />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PlotStatusChart
          data={inventory?.byStatus || []}
          loading={loading}
          error={sectionErrors.inventory}
          onRetry={refresh}
        />
        <ProjectInventoryChart
          data={inventory?.byProject || []}
          loading={loading}
          error={sectionErrors.inventory}
          onRetry={refresh}
        />
        <MonthlyExpensesChart
          data={expenses?.monthlyChart || []}
          loading={loading}
          error={sectionErrors.expenses}
          onRetry={refresh}
        />
        <ExpenseCategoryChart
          data={expenses?.byCategory || []}
          loading={loading}
          error={sectionErrors.expenses}
          onRetry={refresh}
        />
      </div>

      {/* Project Overview & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <ProjectOverviewTable
            data={inventory?.availableByProject || []}
            loading={loading}
            error={sectionErrors.inventory}
            onRetry={refresh}
          />
        </div>
        <div className="xl:col-span-6">
          <RecentActivityFeed
            activities={recentActivity?.activities || []}
            loading={loading}
            error={sectionErrors.recentActivity}
            onRetry={refresh}
          />
        </div>
      </div>
    </div>
  );
}
