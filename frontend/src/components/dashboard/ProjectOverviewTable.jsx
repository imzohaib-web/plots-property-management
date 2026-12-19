import React from 'react';
import { Building2 } from 'lucide-react';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';

export function ProjectOverviewTable({ data = [], loading, error, onRetry }) {
  const totals = data.reduce(
    (acc, item) => ({
      availableCount: acc.availableCount + (item.availableCount || 0),
      pricedCount: acc.pricedCount + (item.pricedCount || 0),
      totalDemandValue: acc.totalDemandValue + (item.totalDemandValue || 0),
    }),
    { availableCount: 0, pricedCount: 0, totalDemandValue: 0 }
  );

  return (
    <Card
      title="Project Inventory Overview"
      subtitle="Available plot counts and demand valuation by project"
      bodyClassName="p-0"
    >
      {loading && data.length === 0 ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      ) : error && data.length === 0 ? (
        <SectionError
          title="Could not load project overview"
          message={error}
          onRetry={onRetry}
          className="m-5"
        />
      ) : data.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No available project inventory"
          description="Available plots grouped by project will appear here."
          className="px-5 py-12"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Project</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3 text-right">Priced</th>
                <th className="px-5 py-3 text-right">Demand Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((row) => (
                <tr
                  key={row.projectId || row.projectName}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {row.projectName}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                    {formatNumber(row.availableCount)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                    {formatNumber(row.pricedCount)}
                  </td>
                  <td
                    className="px-5 py-3 text-right font-medium text-slate-900 tabular-nums"
                    title={formatPKR(row.totalDemandValue)}
                  >
                    <span>{formatPKRCompact(row.totalDemandValue)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/80 font-semibold text-slate-900">
                <td className="px-5 py-3">Total</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatNumber(totals.availableCount)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatNumber(totals.pricedCount)}
                </td>
                <td
                  className="px-5 py-3 text-right tabular-nums"
                  title={formatPKR(totals.totalDemandValue)}
                >
                  {formatPKRCompact(totals.totalDemandValue)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Card>
  );
}
