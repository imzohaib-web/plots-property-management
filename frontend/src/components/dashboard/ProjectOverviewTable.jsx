import React, { useMemo } from 'react';
import { AlertTriangle, Building2, Info } from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';

function isUnspecifiedProject(name) {
  return !name || /unspecified/i.test(name.trim());
}

export function ProjectOverviewTable({
  byProject = [],
  availableByProject = [],
  loading,
  error,
  onRetry,
}) {
  const rows = useMemo(() => {
    const map = new Map();

    byProject.forEach((item) => {
      const key = item.projectId || item.projectName || 'Unspecified';
      map.set(key, {
        key,
        projectId: item.projectId || null,
        projectName: item.projectName || 'Unspecified',
        totalCount: item.count || 0,
        availableCount: 0,
        pricedCount: 0,
        totalDemandValue: 0,
      });
    });

    availableByProject.forEach((item) => {
      const key = item.projectId || item.projectName || 'Unspecified';
      const existing = map.get(key);
      if (existing) {
        existing.availableCount = item.availableCount || 0;
        existing.pricedCount = item.pricedCount || 0;
        existing.totalDemandValue = item.totalDemandValue || 0;
      } else {
        map.set(key, {
          key,
          projectId: item.projectId || null,
          projectName: item.projectName || 'Unspecified',
          totalCount: item.availableCount || 0,
          availableCount: item.availableCount || 0,
          pricedCount: item.pricedCount || 0,
          totalDemandValue: item.totalDemandValue || 0,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const aUnspec = isUnspecifiedProject(a.projectName);
      const bUnspec = isUnspecifiedProject(b.projectName);
      if (aUnspec !== bUnspec) return aUnspec ? 1 : -1;
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.projectName.localeCompare(b.projectName);
    });
  }, [byProject, availableByProject]);

  const maxCount = useMemo(
    () => rows.reduce((max, row) => Math.max(max, row.totalCount), 0),
    [rows]
  );

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, item) => ({
          totalCount: acc.totalCount + item.totalCount,
          availableCount: acc.availableCount + item.availableCount,
          pricedCount: acc.pricedCount + item.pricedCount,
          totalDemandValue: acc.totalDemandValue + item.totalDemandValue,
        }),
        { totalCount: 0, availableCount: 0, pricedCount: 0, totalDemandValue: 0 }
      ),
    [rows]
  );

  return (
    <DashboardPanel
      title="Projects"
      subtitle="Plot count, availability, and demand valuation by project"
      bodyClassName="p-0"
    >
      {loading && rows.length === 0 ? (
        <div
          className="space-y-3 p-5"
          aria-busy="true"
          aria-label="Loading projects overview"
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-9 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]"
            />
          ))}
        </div>
      ) : error && rows.length === 0 ? (
        <SectionError
          title="Could not load projects"
          message={error}
          onRetry={onRetry}
          className="m-5"
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No project inventory"
          description="Plot counts and valuation by project will appear here."
          className="px-5 py-12"
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--pd-border)] bg-[var(--pd-bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--pd-text-muted)]">
                <th scope="col" className="px-5 py-3">
                  Project
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Plots
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Available
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span
                    className="inline-flex cursor-help items-center justify-end gap-1 border-b border-dotted border-[var(--pd-border-strong)]"
                    title="Available plots that have a price set"
                    aria-label="Priced: Available plots that have a price set"
                  >
                    <span>Priced</span>
                    <Info className="h-3 w-3 text-[var(--pd-text-muted)]" aria-hidden="true" />
                  </span>
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Demand Value
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-border)]">
              {rows.map((row) => {
                const unspecified = isUnspecifiedProject(row.projectName);
                const barWidth =
                  maxCount > 0 ? Math.round((row.totalCount / maxCount) * 100) : 0;

                return (
                  <tr
                    key={row.key}
                    className={`transition-colors hover:bg-[var(--pd-bg-canvas)] ${
                      unspecified ? 'bg-[var(--pd-bg-canvas)]/50' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <div className="flex items-center gap-2">
                          {unspecified && (
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0 text-[var(--pd-warning)]"
                              aria-label="Unassigned project"
                              title="Plots without an assigned project"
                            />
                          )}
                          <span
                            className={
                              unspecified
                                ? 'font-medium text-[var(--pd-text-muted)]'
                                : 'font-medium text-[var(--pd-text-primary)]'
                            }
                          >
                            {row.projectName}
                          </span>
                        </div>

                        <div
                          className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--pd-accent-primary-tint)] sm:w-28 lg:w-36"
                          aria-hidden="true"
                        >
                          <motion.div
                            className={`h-full rounded-full ${
                              unspecified
                                ? 'bg-[var(--pd-accent-primary)] opacity-45'
                                : 'bg-[var(--pd-accent-primary)]'
                            }`}
                            initial={{ width: 0 }}
                            animate={{ width: `${barWidth}%` }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </div>
                      </div>
                    </td>

                    <td
                      className={`px-4 py-3.5 text-right font-medium tabular-nums ${
                        unspecified
                          ? 'text-[var(--pd-text-muted)]'
                          : 'text-[var(--pd-text-primary)]'
                      }`}
                    >
                      {formatNumber(row.totalCount)}
                    </td>

                    <td
                      className={`px-4 py-3.5 text-right font-semibold tabular-nums ${
                        unspecified
                          ? 'text-[var(--pd-text-muted)]'
                          : 'text-[var(--pd-accent-primary)]'
                      }`}
                    >
                      {formatNumber(row.availableCount)}
                    </td>

                    <td
                      className={`px-4 py-3.5 text-right tabular-nums ${
                        unspecified
                          ? 'text-[var(--pd-text-muted)]'
                          : 'text-[var(--pd-text-secondary)]'
                      }`}
                    >
                      {formatNumber(row.pricedCount)}
                    </td>

                    <td
                      className={`px-5 py-3.5 text-right font-medium tabular-nums ${
                        unspecified
                          ? 'text-[var(--pd-text-muted)]'
                          : 'text-[var(--pd-text-primary)]'
                      }`}
                      title={formatPKR(row.totalDemandValue)}
                    >
                      {formatPKRCompact(row.totalDemandValue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-[var(--pd-border-strong)] bg-[var(--pd-bg-subtle)] font-semibold text-[var(--pd-text-primary)]">
                <td className="px-5 py-3">Total</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatNumber(totals.totalCount)}
                </td>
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
    </DashboardPanel>
  );
}
