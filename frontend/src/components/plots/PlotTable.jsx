import React from 'react';
import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import {
  formatMarla,
  formatPriceCompact,
  formatPriceExact,
  formatPricePerMarla,
  formatRoadWidth,
  getProjectName,
  isPlotIncomplete,
} from '../../utils/plotFormatters';

export const PLOT_TABLE_COLUMNS = [
  { key: 'location', label: 'Location' },
  { key: 'size', label: 'Size' },
  { key: 'features', label: 'Features' },
  { key: 'areaType', label: 'Area type' },
  { key: 'demandPrice', label: 'Demand price' },
  { key: 'status', label: 'Status' },
];

function SortableHeader({
  field,
  label,
  sortBy,
  sortOrder,
  onSort,
  align = 'left',
  className = '',
}) {
  const isActive = sortBy === field;
  const Icon = !isActive ? ChevronsUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = isActive
    ? sortOrder === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none';

  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`group inline-flex items-center gap-1 whitespace-nowrap transition hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
          align === 'right' ? 'flex-row-reverse' : ''
        } ${isActive ? 'text-[var(--pd-text-primary)]' : ''}`}
      >
        <span>{label}</span>
        <Icon
          className={`h-3 w-3 transition-opacity ${
            isActive
              ? 'text-[var(--pd-accent-primary)] opacity-100'
              : 'text-[var(--pd-text-muted)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function UnspecifiedCell({ onAdd }) {
  return (
    <span className="inline-flex items-center gap-1.5" title="Not specified">
      <span className="text-[var(--pd-text-muted)]">—</span>
      {onAdd && (
        <span className="rounded-[var(--pd-radius-sm)] px-1 py-0.5 text-[10px] font-medium text-[var(--pd-accent-primary)] opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100">
          Add
        </span>
      )}
    </span>
  );
}

function buildFeatureTags(plot) {
  const tags = [];
  const hasRoadWidth =
    plot.roadWidth !== null &&
    plot.roadWidth !== undefined &&
    Number.isFinite(Number(plot.roadWidth));

  if (hasRoadWidth) {
    tags.push(formatRoadWidth(plot.roadWidth));
  }

  (plot.categories || []).forEach((cat) => {
    if (!cat || typeof cat !== 'string') return;
    const trimmed = cat.trim();
    if (!trimmed) return;
    // Remove duplicate "<N> ft Road" chip when roadWidth is already present
    if (hasRoadWidth && /^\d+\s*ft\s*road$/i.test(trimmed)) {
      return;
    }
    tags.push(trimmed);
  });

  return tags;
}

function isPremiumFeature(tag) {
  return /^(corner|pair)$/i.test(String(tag).trim());
}

export function PlotTable({
  plots = [],
  sortBy,
  sortOrder,
  onSort,
  onView,
  density = 'comfortable',
  visibleColumns = {
    location: true,
    size: true,
    features: true,
    areaType: true,
    demandPrice: true,
    status: true,
  },
}) {
  const cellPy = density === 'compact' ? 'py-2' : 'py-3.5';
  const thBase =
    'sticky top-14 z-10 whitespace-nowrap bg-[var(--pd-bg-subtle)] py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--pd-text-muted)] border-b border-[var(--pd-border)]';

  return (
    <div className="hidden overflow-x-auto xl:overflow-x-visible lg:block">
      <table className="w-full min-w-[780px] xl:min-w-full border-collapse text-left text-xs">
        <thead>
          <tr>
            <SortableHeader
              field="plotNumber"
              label="Plot"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className={`${thBase} pl-5 pr-3`}
            />

            {visibleColumns.location && (
              <th scope="col" className={`${thBase} px-3`}>
                Location
              </th>
            )}

            {visibleColumns.size && (
              <SortableHeader
                field="sizeMarla"
                label="Size"
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={onSort}
                align="right"
                className={`${thBase} px-3 text-right`}
              />
            )}

            {visibleColumns.features && (
              <th scope="col" className={`${thBase} px-3`}>
                Features
              </th>
            )}

            {visibleColumns.areaType && (
              <th scope="col" className={`${thBase} px-3`}>
                Area type
              </th>
            )}

            {visibleColumns.demandPrice && (
              <SortableHeader
                field="demandPrice"
                label="Demand price"
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={onSort}
                align="right"
                className={`${thBase} px-3 text-right`}
              />
            )}

            {visibleColumns.status && (
              <th scope="col" className={`${thBase} pl-3 pr-5`}>
                Status
              </th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--pd-border)]">
          {plots.map((plot) => {
            const rawProjectName = getProjectName(plot.projectId);
            const hasProject = rawProjectName !== 'Unspecified';
            const subLocation = [
              plot.block ? plot.block : null,
              plot.sector ? `Sector ${plot.sector}` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            const hasSize =
              plot.sizeMarla !== null &&
              plot.sizeMarla !== undefined &&
              plot.sizeMarla !== '';
            const featureTags = buildFeatureTags(plot);
            const demandPrice = formatPriceCompact(plot.demandPrice);
            const demandPriceExact = formatPriceExact(plot.demandPrice);
            const pricePerMarla = formatPricePerMarla(
              plot.demandPrice,
              plot.sizeMarla
            );
            const soldPrice = formatPriceCompact(plot.soldPrice);
            const incomplete = isPlotIncomplete(plot);

            return (
              <tr
                key={plot._id}
                tabIndex={0}
                onClick={() => onView(plot)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onView(plot);
                  }
                }}
                className="group/row cursor-pointer transition-colors duration-150 hover:bg-[var(--pd-bg-canvas)] focus-visible:bg-[var(--pd-bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pd-focus-ring)]"
              >
                {/* 1) Plot */}
                <td className={`whitespace-nowrap pl-5 pr-3 ${cellPy}`}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--pd-text-primary)] tabular-nums">
                      {plot.plotNumber}
                    </span>
                    {incomplete && (
                      <span
                        className="rounded-[var(--pd-radius-sm)] border border-[var(--pd-warning-border)] bg-[var(--pd-warning-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--pd-warning-text)]"
                        title="Missing project, block, or demand price"
                      >
                        Incomplete
                      </span>
                    )}
                  </div>
                </td>

                {/* 2) Location */}
                {visibleColumns.location && (
                  <td className={`px-3 ${cellPy}`}>
                    {hasProject ? (
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--pd-text-primary)]">
                          {rawProjectName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--pd-text-muted)]">
                          {subLocation || (
                            <span title="Block/Sector not specified">—</span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <UnspecifiedCell onAdd={() => onView(plot)} />
                        {subLocation && (
                          <p className="mt-0.5 text-[11px] text-[var(--pd-text-muted)]">
                            {subLocation}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                )}

                {/* 3) Size */}
                {visibleColumns.size && (
                  <td
                    className={`whitespace-nowrap px-3 text-right text-[var(--pd-text-secondary)] tabular-nums ${cellPy}`}
                  >
                    {hasSize ? (
                      formatMarla(plot.sizeMarla)
                    ) : (
                      <UnspecifiedCell onAdd={() => onView(plot)} />
                    )}
                  </td>
                )}

                {/* 4) Features (Corner / Pair / Road width) */}
                {visibleColumns.features && (
                  <td className={`px-3 ${cellPy}`}>
                    {featureTags.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1">
                        {featureTags.slice(0, 3).map((tag) => {
                          const premium = isPremiumFeature(tag);
                          return (
                            <span
                              key={tag}
                              className={`rounded-[var(--pd-radius-sm)] border px-1.5 py-0.5 text-[11px] tabular-nums ${
                                premium
                                  ? 'border-[var(--pd-accent-primary)]/40 bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)]'
                                  : 'border-[var(--pd-border-strong)] bg-[var(--pd-bg-subtle)] font-medium text-[var(--pd-text-primary)]'
                              }`}
                            >
                              {tag}
                            </span>
                          );
                        })}
                        {featureTags.length > 3 && (
                          <span
                            className="text-[11px] font-medium text-[var(--pd-text-secondary)] tabular-nums"
                            title={featureTags.slice(3).join(', ')}
                          >
                            +{featureTags.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <UnspecifiedCell onAdd={() => onView(plot)} />
                    )}
                  </td>
                )}

                {/* 5) Area type */}
                {visibleColumns.areaType && (
                  <td
                    className={`whitespace-nowrap px-3 text-[var(--pd-text-muted)] ${cellPy}`}
                  >
                    {plot.areaType ? (
                      plot.areaType
                    ) : (
                      <UnspecifiedCell onAdd={() => onView(plot)} />
                    )}
                  </td>
                )}

                {/* 6) Demand price */}
                {visibleColumns.demandPrice && (
                  <td className={`whitespace-nowrap px-3 text-right ${cellPy}`}>
                    {demandPrice ? (
                      <div>
                        <p
                          className="text-sm font-semibold text-[var(--pd-text-primary)] tabular-nums"
                          title={demandPriceExact}
                        >
                          {demandPrice}
                        </p>
                        {pricePerMarla && (
                          <p className="mt-0.5 text-[11px] font-medium text-[var(--pd-text-secondary)] tabular-nums">
                            {pricePerMarla}
                          </p>
                        )}
                        {plot.status === 'Sold' && soldPrice && (
                          <p
                            className="mt-0.5 text-[10px] text-[var(--pd-text-muted)] tabular-nums"
                            title={formatPriceExact(plot.soldPrice)}
                          >
                            Sold: {soldPrice}
                          </p>
                        )}
                      </div>
                    ) : (
                      <UnspecifiedCell onAdd={() => onView(plot)} />
                    )}
                  </td>
                )}

                {/* 7) Status + hover chevron */}
                {visibleColumns.status && (
                  <td className={`whitespace-nowrap pl-3 pr-5 ${cellPy}`}>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={plot.status} />
                      <ChevronRight
                        className="h-4 w-4 text-[var(--pd-text-muted)] opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-visible/row:opacity-100"
                        aria-hidden="true"
                      />
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
