import React from 'react';
import {
  BadgeCheck,
  Banknote,
  Building,
  CheckCircle2,
  Clock,
  Layers,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';
import { SectionError } from '../common/SectionError';

function KpiSkeleton({ count = 4, columns = 'lg:grid-cols-4' }) {
  return (
    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${columns}`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="mt-4 h-7 w-28 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function StatCard({ label, value, subtext, icon: Icon, iconTone = 'slate', title }) {
  const toneClasses = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            toneClasses[iconTone] || toneClasses.slate
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <p
        className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums"
        title={title}
      >
        {value}
      </p>

      {subtext && (
        <p className="mt-1.5 truncate text-xs text-slate-500 tabular-nums">
          {subtext}
        </p>
      )}
    </div>
  );
}

export function SummaryCards({ overview, loading, error, onRetry }) {
  if (loading && !overview) {
    return (
      <div className="space-y-4">
        <KpiSkeleton count={4} columns="lg:grid-cols-4" />
        <KpiSkeleton count={3} columns="lg:grid-cols-3" />
      </div>
    );
  }

  if (!overview) {
    return (
      <SectionError
        title="Could not load dashboard summary"
        message={error || 'The server returned no overview data.'}
        onRetry={onRetry}
      />
    );
  }

  const plotStats = overview.plotStatistics || {};
  const financialStats = overview.financialStatistics || {};

  const totalPlots = plotStats.totalPlots ?? 0;
  const availablePlots = plotStats.availablePlots ?? 0;
  const reservedPlots = plotStats.reservedPlots ?? 0;
  const soldPlots = plotStats.soldPlots ?? 0;
  const unavailablePlots = plotStats.unavailablePlots ?? 0;

  const demandValue = financialStats.totalInventoryDemandValue ?? 0;
  const soldValue = financialStats.totalSoldValue ?? 0;
  const currentMonthExpenses = financialStats.currentMonthExpenses ?? 0;
  const totalExpenses = financialStats.totalExpenses ?? 0;

  const availableShare =
    totalPlots > 0 ? Math.round((availablePlots / totalPlots) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Plot Count KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Plots"
          value={formatNumber(totalPlots)}
          subtext={
            unavailablePlots > 0
              ? `${formatNumber(unavailablePlots)} marked unavailable`
              : 'Across all projects'
          }
          icon={Layers}
          iconTone="slate"
        />
        <StatCard
          label="Available Plots"
          value={formatNumber(availablePlots)}
          subtext={`${availableShare}% of total inventory`}
          icon={CheckCircle2}
          iconTone="emerald"
        />
        <StatCard
          label="Reserved Plots"
          value={formatNumber(reservedPlots)}
          subtext="Pending finalization"
          icon={Clock}
          iconTone="amber"
        />
        <StatCard
          label="Sold Plots"
          value={formatNumber(soldPlots)}
          subtext="Completed sales"
          icon={BadgeCheck}
          iconTone="indigo"
        />
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          label="Total Inventory Demand Value"
          value={formatPKRCompact(demandValue)}
          title={formatPKR(demandValue)}
          subtext={`Exact: ${formatPKR(demandValue)}`}
          icon={Building}
          iconTone="indigo"
        />
        <StatCard
          label="Total Sold Value"
          value={formatPKRCompact(soldValue)}
          title={formatPKR(soldValue)}
          subtext={`Exact: ${formatPKR(soldValue)}`}
          icon={TrendingUp}
          iconTone="emerald"
        />
        <StatCard
          label="Current Month Expenses"
          value={formatPKRCompact(currentMonthExpenses)}
          title={formatPKR(currentMonthExpenses)}
          subtext={`All-time total: ${formatPKRCompact(totalExpenses)}`}
          icon={Receipt}
          iconTone="rose"
        />
      </div>
    </div>
  );
}
