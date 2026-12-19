import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AREA_TYPES, PLOT_STATUSES } from '../../constants/plotOptions';
import { formatNumber } from '../../utils/formatters';

const FILTER_KEYS = [
  'projectId',
  'block',
  'sector',
  'sizeMarla',
  'areaType',
  'category',
  'roadWidth',
  'minPrice',
  'maxPrice',
  'status',
];

function pickFilters(source = {}) {
  return FILTER_KEYS.reduce((result, key) => {
    result[key] = source[key] ?? '';
    return result;
  }, {});
}

const labelClass =
  'mb-1.5 block text-[11px] font-medium text-[var(--pd-text-secondary)]';
const inputClass =
  'w-full rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs text-[var(--pd-text-primary)] transition placeholder:text-[var(--pd-text-muted)] focus:border-[var(--pd-accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pd-focus-ring)]/20';

export function PlotFilters({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  onClearAll,
  activeFilterCount,
  hasActiveFilters,
  projectOptions = [],
  projectCounts = { byId: {}, unspecified: 0 },
  totalPlots = null,
  categoryOptions = [],
  needsInfo = false,
  onToggleNeedsInfo,
  onRefresh,
  onAddPlot,
  busy = false,
}) {
  const [searchInput, setSearchInput] = useState(search);
  const [values, setValues] = useState(() => pickFilters(filters));
  const lastSentFiltersRef = useRef(pickFilters(filters));
  const [isOpen, setIsOpen] = useState(false);

  // Keep the local input in sync when the URL changes (clear, back/forward).
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Debounce typing so an API request is not fired on every keystroke.
  useEffect(() => {
    if (searchInput === search) return undefined;

    const timer = setTimeout(() => {
      onSearchChange(searchInput);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, search, onSearchChange]);

  // Adopt external URL changes (clear all, back/forward) without clobbering
  // in-progress local edits that are waiting for their debounce window.
  useEffect(() => {
    const incoming = pickFilters(filters);
    const lastSent = lastSentFiltersRef.current;
    const hasExternalChange = FILTER_KEYS.some(
      (key) => incoming[key] !== lastSent[key]
    );

    if (hasExternalChange) {
      lastSentFiltersRef.current = incoming;
      setValues(incoming);
    }
  }, [filters]);

  // Apply all advanced filters in one debounced URL update.
  useEffect(() => {
    const lastSent = lastSentFiltersRef.current;
    const hasLocalChanges = FILTER_KEYS.some(
      (key) => values[key] !== lastSent[key]
    );
    if (!hasLocalChanges) return undefined;

    const timer = setTimeout(() => {
      lastSentFiltersRef.current = values;
      onFiltersChange(values);
    }, 250);

    return () => clearTimeout(timer);
  }, [values, onFiltersChange]);

  const handleFilterInput = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  // Immediate update for quick filter controls (segmented project, toggle chips, status select)
  const applyImmediateFilter = (key, value) => {
    const next = { ...values, [key]: value };
    setValues(next);
    lastSentFiltersRef.current = next;
    onFiltersChange(next);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    onSearchChange(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    onSearchChange('');
  };

  // Build active filter chips for removable display
  const activeChips = [];
  if (search) {
    activeChips.push({
      key: 'search',
      label: `Search: "${search}"`,
      onRemove: handleClearSearch,
    });
  }
  if (values.projectId) {
    const projName =
      values.projectId === 'unspecified'
        ? 'Unspecified'
        : projectOptions.find((p) => p.id === values.projectId)?.name || 'Project';
    activeChips.push({
      key: 'projectId',
      label: `Project: ${projName}`,
      onRemove: () => applyImmediateFilter('projectId', ''),
    });
  }
  if (values.status) {
    activeChips.push({
      key: 'status',
      label: `Status: ${values.status}`,
      onRemove: () => applyImmediateFilter('status', ''),
    });
  }
  if (values.category) {
    activeChips.push({
      key: 'category',
      label: `Feature: ${values.category}`,
      onRemove: () => applyImmediateFilter('category', ''),
    });
  }
  if (values.areaType) {
    activeChips.push({
      key: 'areaType',
      label: `Area: ${values.areaType}`,
      onRemove: () => applyImmediateFilter('areaType', ''),
    });
  }
  if (values.block) {
    activeChips.push({
      key: 'block',
      label: `Block: ${values.block}`,
      onRemove: () => applyImmediateFilter('block', ''),
    });
  }
  if (values.sector) {
    activeChips.push({
      key: 'sector',
      label: `Sector: ${values.sector}`,
      onRemove: () => applyImmediateFilter('sector', ''),
    });
  }
  if (values.sizeMarla !== '') {
    activeChips.push({
      key: 'sizeMarla',
      label: `Size: ${values.sizeMarla} Marla`,
      onRemove: () => applyImmediateFilter('sizeMarla', ''),
    });
  }
  if (values.roadWidth !== '') {
    activeChips.push({
      key: 'roadWidth',
      label: `Road: ${values.roadWidth} ft`,
      onRemove: () => applyImmediateFilter('roadWidth', ''),
    });
  }
  if (values.minPrice !== '') {
    activeChips.push({
      key: 'minPrice',
      label: `Min: PKR ${formatNumber(values.minPrice)}`,
      onRemove: () => applyImmediateFilter('minPrice', ''),
    });
  }
  if (values.maxPrice !== '') {
    activeChips.push({
      key: 'maxPrice',
      label: `Max: PKR ${formatNumber(values.maxPrice)}`,
      onRemove: () => applyImmediateFilter('maxPrice', ''),
    });
  }
  if (needsInfo) {
    activeChips.push({
      key: 'needsInfo',
      label: 'Needs info',
      onRemove: onToggleNeedsInfo,
    });
  }

  const advancedOnlyCount = [
    values.block,
    values.sector,
    values.sizeMarla,
    values.roadWidth,
    values.minPrice,
    values.maxPrice,
  ].filter((v) => v !== '').length;

  return (
    <div className="space-y-3">
      {/* Flat Toolbar Row */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1 lg:max-w-md">
          <label htmlFor="plot-search" className="sr-only">
            Search plots by plot number, project, sector, or size
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-text-muted)]"
            aria-hidden="true"
          />
          <input
            id="plot-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search plot number, project, sector, or size..."
            autoComplete="off"
            className="w-full rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] py-2 pl-9 pr-9 text-xs text-[var(--pd-text-primary)] transition placeholder:text-[var(--pd-text-muted)] focus:border-[var(--pd-accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pd-focus-ring)]/20 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-muted)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleNeedsInfo}
            aria-pressed={needsInfo}
            className={`inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1 ${
              needsInfo
                ? 'border-[var(--pd-warning-border)] bg-[var(--pd-warning-bg)] text-[var(--pd-warning-text)]'
                : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)]'
            }`}
            title="Filter plots missing project, block, or demand price"
          >
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Needs info
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            aria-expanded={isOpen}
            aria-controls="advanced-plot-filters"
            className={`inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1 ${
              isOpen || advancedOnlyCount > 0
                ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
                : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {advancedOnlyCount > 0 && (
              <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--pd-accent-primary)] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[var(--pd-text-on-hero)] tabular-nums">
                {advancedOnlyCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${busy ? 'animate-spin motion-reduce:animate-none' : ''}`}
              aria-hidden="true"
            />
            {busy ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            onClick={onAddPlot}
            className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Plot
          </button>
        </div>
      </div>

      {/* Quick Filters Row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Segmented Project Control */}
        <div
          role="group"
          aria-label="Filter by project"
          className="inline-flex flex-wrap items-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-0.5"
        >
          <button
            type="button"
            onClick={() => applyImmediateFilter('projectId', '')}
            aria-pressed={values.projectId === ''}
            className={`rounded-[var(--pd-radius-md)] px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
              values.projectId === ''
                ? 'bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
                : 'text-[var(--pd-text-secondary)] hover:text-[var(--pd-text-primary)]'
            }`}
          >
            All
            {totalPlots !== null && (
              <span className="ml-1 opacity-75 tabular-nums">
                {formatNumber(totalPlots)}
              </span>
            )}
          </button>

          {projectOptions.map((project) => {
            const active = values.projectId === project.id;
            const count = projectCounts.byId?.[project.id];
            return (
              <button
                key={project.id}
                type="button"
                onClick={() =>
                  applyImmediateFilter('projectId', active ? '' : project.id)
                }
                aria-pressed={active}
                className={`rounded-[var(--pd-radius-md)] px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  active
                    ? 'bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
                    : 'text-[var(--pd-text-secondary)] hover:text-[var(--pd-text-primary)]'
                }`}
              >
                {project.name}
                {count !== undefined && (
                  <span className="ml-1 opacity-75 tabular-nums">
                    {formatNumber(count)}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              applyImmediateFilter(
                'projectId',
                values.projectId === 'unspecified' ? '' : 'unspecified'
              )
            }
            aria-pressed={values.projectId === 'unspecified'}
            className={`rounded-[var(--pd-radius-md)] px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
              values.projectId === 'unspecified'
                ? 'bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
                : 'text-[var(--pd-text-muted)] hover:text-[var(--pd-text-primary)]'
            }`}
          >
            Unspecified
            {projectCounts.unspecified > 0 && (
              <span className="ml-1 opacity-75 tabular-nums">
                {formatNumber(projectCounts.unspecified)}
              </span>
            )}
          </button>
        </div>

        {/* Feature & Area Toggle Chips */}
        <button
          type="button"
          onClick={() =>
            applyImmediateFilter(
              'category',
              values.category === 'Corner' ? '' : 'Corner'
            )
          }
          aria-pressed={values.category === 'Corner'}
          className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            values.category === 'Corner'
              ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
              : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
          }`}
        >
          Corner
        </button>

        <button
          type="button"
          onClick={() =>
            applyImmediateFilter('category', values.category === 'Pair' ? '' : 'Pair')
          }
          aria-pressed={values.category === 'Pair'}
          className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            values.category === 'Pair'
              ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
              : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
          }`}
        >
          Pair
        </button>

        <button
          type="button"
          onClick={() =>
            applyImmediateFilter(
              'areaType',
              values.areaType === 'Possession Area' ? '' : 'Possession Area'
            )
          }
          aria-pressed={values.areaType === 'Possession Area'}
          className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            values.areaType === 'Possession Area'
              ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
              : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
          }`}
        >
          Possession
        </button>

        <button
          type="button"
          onClick={() =>
            applyImmediateFilter(
              'areaType',
              values.areaType === 'Cutting Area' ? '' : 'Cutting Area'
            )
          }
          aria-pressed={values.areaType === 'Cutting Area'}
          className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            values.areaType === 'Cutting Area'
              ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
              : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
          }`}
        >
          Cutting
        </button>

        {/* Status Select */}
        <select
          aria-label="Filter by status"
          value={values.status}
          onChange={(event) => applyImmediateFilter('status', event.target.value)}
          className="rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] py-1.5 pl-2.5 pr-7 text-xs font-medium text-[var(--pd-text-secondary)] transition focus:border-[var(--pd-accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pd-focus-ring)]/20"
        >
          <option value="">All statuses</option>
          {PLOT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {/* Active Removable Filter Chips */}
      {(activeChips.length > 0 || hasActiveFilters) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] py-0.5 pl-2.5 pr-1.5 text-[11px] font-medium text-[var(--pd-text-secondary)]"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label} filter`}
                className="rounded-full p-0.5 text-[var(--pd-text-muted)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}

          {(activeChips.length > 0 || hasActiveFilters) && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-[var(--pd-radius-md)] px-2 py-1 text-[11px] font-medium text-[var(--pd-accent-primary)] transition hover:bg-[var(--pd-accent-primary-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Advanced Filter Panel (Long Tail) */}
      {isOpen && (
        <section
          id="advanced-plot-filters"
          aria-label="Advanced plot filters"
          className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-block" className={labelClass}>
                Block
              </label>
              <input
                id="filter-block"
                type="text"
                value={values.block}
                onChange={(event) => handleFilterInput('block', event.target.value)}
                placeholder="e.g. G Block"
                autoComplete="off"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-sector" className={labelClass}>
                Sector
              </label>
              <input
                id="filter-sector"
                type="text"
                value={values.sector}
                onChange={(event) => handleFilterInput('sector', event.target.value)}
                placeholder="e.g. P4"
                autoComplete="off"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-size" className={labelClass}>
                Plot size (marla)
              </label>
              <input
                id="filter-size"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={values.sizeMarla}
                onChange={(event) =>
                  handleFilterInput('sizeMarla', event.target.value)
                }
                placeholder="Exact size"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-road-width" className={labelClass}>
                Road width (ft)
              </label>
              <input
                id="filter-road-width"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={values.roadWidth}
                onChange={(event) =>
                  handleFilterInput('roadWidth', event.target.value)
                }
                placeholder="Exact width"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-area-type" className={labelClass}>
                Area type
              </label>
              <select
                id="filter-area-type"
                value={values.areaType}
                onChange={(event) =>
                  handleFilterInput('areaType', event.target.value)
                }
                className={inputClass}
              >
                <option value="">All area types</option>
                {AREA_TYPES.map((areaType) => (
                  <option key={areaType} value={areaType}>
                    {areaType}
                  </option>
                ))}
                <option value="unspecified">Unspecified</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-category" className={labelClass}>
                Category / feature
              </label>
              <select
                id="filter-category"
                value={values.category}
                onChange={(event) =>
                  handleFilterInput('category', event.target.value)
                }
                className={inputClass}
              >
                <option value="">All categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                {values.category &&
                  !categoryOptions.includes(values.category) && (
                    <option value={values.category}>{values.category}</option>
                  )}
              </select>
            </div>

            <div>
              <label htmlFor="filter-min-price" className={labelClass}>
                Minimum price (PKR)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="100000"
                inputMode="numeric"
                value={values.minPrice}
                onChange={(event) =>
                  handleFilterInput('minPrice', event.target.value)
                }
                placeholder="e.g. 5000000"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className={labelClass}>
                Maximum price (PKR)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="100000"
                inputMode="numeric"
                value={values.maxPrice}
                onChange={(event) =>
                  handleFilterInput('maxPrice', event.target.value)
                }
                placeholder="e.g. 25000000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--pd-border)] pt-3 text-[11px] text-[var(--pd-text-muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>Filters are applied on the server. Blank fields are ignored.</p>
            <p>
              Use <span className="font-medium text-[var(--pd-text-secondary)]">Unspecified</span>{' '}
              to find plots missing optional values.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
