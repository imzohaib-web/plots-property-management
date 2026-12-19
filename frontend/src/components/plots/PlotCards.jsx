import React from 'react';
import { ChevronRight } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { CategoryChips } from './CategoryChips';
import { formatDate } from '../../utils/formatters';
import {
  formatMarla,
  formatPriceCompact,
  formatPriceExact,
  formatPricePerMarla,
  formatRoadWidth,
  getProjectName,
  isPlotIncomplete,
} from '../../utils/plotFormatters';

function CardField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-xs font-medium text-slate-700">
        {children}
      </dd>
    </div>
  );
}

export function PlotCards({ plots = [], onView }) {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:hidden">
      {plots.map((plot) => {
        const projectName = getProjectName(plot.projectId);
        const price = formatPriceCompact(plot.demandPrice);
        const pricePerMarla = formatPricePerMarla(plot.demandPrice, plot.sizeMarla);
        const soldPrice = formatPriceCompact(plot.soldPrice);
        const blockLabel = plot.block || '—';
        const incomplete = isPlotIncomplete(plot);

        return (
          <article
            key={plot._id}
            onClick={() => onView(plot)}
            className="cursor-pointer rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-4 transition hover:border-[var(--pd-border-strong)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--pd-text-muted)]">
                    Plot
                  </p>
                  {incomplete && (
                    <span className="rounded-[var(--pd-radius-sm)] border border-[var(--pd-warning-border)] bg-[var(--pd-warning-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--pd-warning-text)]">
                      Incomplete
                    </span>
                  )}
                </div>
                <h3 className="truncate font-mono text-base font-semibold text-[var(--pd-text-primary)] tabular-nums">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onView(plot);
                    }}
                    className="rounded text-left transition hover:text-[var(--pd-accent-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
                    title="Open plot details"
                  >
                    {plot.plotNumber}
                  </button>
                </h3>
              </div>
              <StatusBadge status={plot.status} />
            </div>

            <p className="mt-1 truncate text-xs text-slate-500">
              <span
                className={projectName === 'Unspecified' ? 'text-slate-400' : ''}
                title={projectName}
              >
                {projectName}
              </span>
              <span className="mx-1 text-slate-300">·</span>
              {blockLabel}
              {plot.sector && (
                <>
                  <span className="mx-1 text-slate-300">·</span>
                  Sector {plot.sector}
                </>
              )}
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
              <CardField label="Size">
                {plot.sizeMarla === null || plot.sizeMarla === undefined ? (
                  <span className="text-slate-400">Unspecified</span>
                ) : (
                  formatMarla(plot.sizeMarla)
                )}
              </CardField>
              <CardField label="Demand Price">
                {price ? (
                  <div>
                    <span
                      className="font-semibold text-[var(--pd-text-primary)] tabular-nums"
                      title={formatPriceExact(plot.demandPrice)}
                    >
                      {price}
                    </span>
                    {pricePerMarla && (
                      <span className="mt-0.5 block text-[10px] font-medium text-[var(--pd-text-secondary)] tabular-nums">
                        {pricePerMarla}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-[var(--pd-text-muted)]" title="Not specified">—</span>
                )}
                {plot.status === 'Sold' && soldPrice && (
                  <span className="mt-0.5 block text-[10px] font-normal text-slate-400 tabular-nums">
                    Sold: {soldPrice}
                  </span>
                )}
              </CardField>
              <CardField label="Area Type">
                {plot.areaType || (
                  <span className="text-slate-400">Unspecified</span>
                )}
              </CardField>
              <CardField label="Road Width">
                {plot.roadWidth === null || plot.roadWidth === undefined ? (
                  <span className="text-slate-400">Unspecified</span>
                ) : (
                  formatRoadWidth(plot.roadWidth)
                )}
              </CardField>
            </dl>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Features
              </span>
              <CategoryChips categories={plot.categories} max={4} />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-400">
                Added {formatDate(plot.createdAt)}
              </span>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onView(plot);
                }}
                className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-label={`View details for plot ${plot.plotNumber}`}
              >
                View details
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
