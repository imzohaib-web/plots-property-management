import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Columns3,
  MapPin,
  Plus,
  SearchX,
  X,
} from 'lucide-react';
import { usePlotQueryState } from '../hooks/usePlotQueryState';
import { usePlotsData } from '../hooks/usePlotsData';
import { usePlotReferenceData } from '../hooks/usePlotReferenceData';
import { PlotFilters } from '../components/plots/PlotFilters';
import { PLOT_TABLE_COLUMNS, PlotTable } from '../components/plots/PlotTable';
import { PlotCards } from '../components/plots/PlotCards';
import { PlotPagination } from '../components/plots/PlotPagination';
import { PlotInventorySkeleton } from '../components/plots/PlotInventorySkeleton';
import { AddPlotModal } from '../components/plots/AddPlotModal';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SectionError } from '../components/common/SectionError';
import { EmptyState } from '../components/common/EmptyState';
import { formatNumber } from '../utils/formatters';
import { isPlotIncomplete } from '../utils/plotFormatters';

const DENSITY_STORAGE_KEY = 'pd_plots_density';
const COLUMNS_STORAGE_KEY = 'pd_plots_columns';
const PAGE_SIZE_STORAGE_KEY = 'pd_plots_page_size';
const DEFAULT_PLOTS_PAGE_SIZE = 25;

const DEFAULT_VISIBLE_COLUMNS = {
  location: true,
  size: true,
  features: true,
  areaType: true,
  demandPrice: true,
  status: true,
};

function loadDensity() {
  try {
    const saved = localStorage.getItem(DENSITY_STORAGE_KEY);
    return saved === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

function loadVisibleColumns() {
  try {
    const raw = localStorage.getItem(COLUMNS_STORAGE_KEY);
    if (!raw) return DEFAULT_VISIBLE_COLUMNS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_VISIBLE_COLUMNS, ...parsed };
  } catch {
    return DEFAULT_VISIBLE_COLUMNS;
  }
}

function loadPageSize() {
  try {
    const saved = Number(localStorage.getItem(PAGE_SIZE_STORAGE_KEY));
    return [10, 25, 50, 100].includes(saved) ? saved : DEFAULT_PLOTS_PAGE_SIZE;
  } catch {
    return DEFAULT_PLOTS_PAGE_SIZE;
  }
}

function buildPlotQueryParams(query) {
  const params = {
    page: query.page,
    limit: query.limit,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };

  if (query.search) params.search = query.search;
  if (query.projectId) params.projectId = query.projectId;
  if (query.block.trim()) params.block = query.block.trim();
  if (query.sector.trim()) params.sector = query.sector.trim();
  if (query.sizeMarla !== '') params.sizeMarla = query.sizeMarla;
  if (query.areaType) params.areaType = query.areaType;
  if (query.category) params.category = query.category;
  if (query.roadWidth !== '') params.roadWidth = query.roadWidth;
  if (query.minPrice !== '') params.minPrice = query.minPrice;
  if (query.maxPrice !== '') params.maxPrice = query.maxPrice;
  if (query.status) params.status = query.status;

  return params;
}

function mergeProjects(primary = [], secondary = []) {
  const map = new Map();
  [...primary, ...secondary].forEach((project) => {
    if (project?.id && project?.name && !map.has(project.id)) {
      map.set(project.id, project);
    }
  });
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function mergeCategories(primary = [], secondary = []) {
  const values = [...primary, ...secondary].filter(
    (category) => typeof category === 'string' && category.trim() !== ''
  );
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

export function PlotsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    query,
    setSearch,
    setFilters,
    setPage,
    setLimit,
    setSort,
    clearAll,
    activeFilterCount,
    hasActiveFilters,
  } = usePlotQueryState();

  const apiParams = useMemo(() => buildPlotQueryParams(query), [query]);

  const {
    plots,
    pagination,
    loading,
    refreshing,
    isFetching,
    error,
    lastUpdated,
    refresh,
  } = usePlotsData(apiParams);

  const {
    totalPlots,
    availablePlots,
    soldPlots,
    reservedPlots,
    projectCounts,
    projects: referenceProjects,
    categories: referenceCategories,
    loading: referenceLoading,
    error: referenceError,
    refresh: refreshReference,
  } = usePlotReferenceData();

  const [discovered, setDiscovered] = useState({
    projects: [],
    categories: [],
  });
  const [addOpen, setAddOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [needsInfo, setNeedsInfo] = useState(false);
  const [density, setDensity] = useState(loadDensity);
  const [visibleColumns, setVisibleColumns] = useState(loadVisibleColumns);
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const columnsMenuRef = useRef(null);
  const resultsRef = useRef(null);
  const initializedLimitRef = useRef(false);

  // Apply persisted/default page size (25) when no limit param is in URL
  useEffect(() => {
    if (initializedLimitRef.current) return;
    initializedLimitRef.current = true;
    const urlLimit = new URLSearchParams(location.search).get('limit');
    if (!urlLimit) {
      const targetLimit = loadPageSize();
      if (query.limit !== targetLimit) {
        setLimit(targetLimit);
      }
    }
  }, [location.search, query.limit, setLimit]);

  const handleLimitChange = useCallback(
    (nextLimit) => {
      try {
        localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(nextLimit));
      } catch {
        // ignore storage errors
      }
      setLimit(nextLimit);
    },
    [setLimit]
  );

  const handleToggleNeedsInfo = useCallback(() => {
    setNeedsInfo((v) => !v);
    if (query.page > 1) {
      setPage(1);
    }
  }, [query.page, setPage]);

  useEffect(() => {
    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // ignore storage errors
    }
  }, [density]);

  useEffect(() => {
    try {
      localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(visibleColumns));
    } catch {
      // ignore storage errors
    }
  }, [visibleColumns]);

  useEffect(() => {
    if (!columnsMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (
        columnsMenuRef.current &&
        !columnsMenuRef.current.contains(event.target)
      ) {
        setColumnsMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setColumnsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [columnsMenuOpen]);

  const handleViewPlot = useCallback(
    (plot) => {
      if (!plot?._id) return;
      navigate(`/plots/${plot._id}`, {
        state: {
          from: `${location.pathname}${location.search}`,
        },
      });
    },
    [navigate, location.pathname, location.search]
  );

  // Use loaded rows as a fallback source of real project/category options.
  useEffect(() => {
    if (!plots.length) return;

    setDiscovered((current) => {
      const projectMap = new Map(
        current.projects.map((project) => [project.id, project])
      );
      const categorySet = new Set(current.categories);
      let changed = false;

      plots.forEach((plot) => {
        const rawProject = plot.projectId;
        if (
          rawProject &&
          typeof rawProject === 'object' &&
          rawProject._id &&
          rawProject.name
        ) {
          const id = String(rawProject._id);
          if (!projectMap.has(id)) {
            projectMap.set(id, { id, name: rawProject.name });
            changed = true;
          }
        }

        (plot.categories || []).forEach((category) => {
          if (
            typeof category === 'string' &&
            category.trim() !== '' &&
            !categorySet.has(category)
          ) {
            categorySet.add(category);
            changed = true;
          }
        });
      });

      if (!changed) return current;

      return {
        projects: Array.from(projectMap.values()).sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
        categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b)),
      };
    });
  }, [plots]);

  const projectOptions = useMemo(
    () => mergeProjects(referenceProjects, discovered.projects),
    [referenceProjects, discovered.projects]
  );
  const categoryOptions = useMemo(
    () => mergeCategories(referenceCategories, discovered.categories),
    [referenceCategories, discovered.categories]
  );

  const displayedPlots = useMemo(
    () => (needsInfo ? plots.filter(isPlotIncomplete) : plots),
    [plots, needsInfo]
  );

  const handleRefresh = useCallback(() => {
    refresh();
    refreshReference();
  }, [refresh, refreshReference]);

  const handleCreated = useCallback(
    (plot) => {
      setAddOpen(false);
      setSuccessMessage(`Plot ${plot.plotNumber} was created successfully.`);
      handleRefresh();
    },
    [handleRefresh]
  );

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const handleSort = useCallback(
    (field) => {
      if (query.sortBy === field) {
        setSort(field, query.sortOrder === 'asc' ? 'desc' : 'asc');
        return;
      }
      const defaultOrder = ['demandPrice', 'sizeMarla', 'roadWidth'].includes(field)
        ? 'desc'
        : 'asc';
      setSort(field, defaultOrder);
    },
    [query.sortBy, query.sortOrder, setSort]
  );

  const handlePageChange = useCallback(
    (nextPage) => {
      setPage(nextPage);
      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    [setPage]
  );

  const handleStatusSummaryClick = useCallback(
    (statusValue) => {
      const nextStatus = query.status === statusValue ? '' : statusValue;
      setFilters({ ...query, status: nextStatus });
    },
    [query, setFilters]
  );

  const handleClearAll = useCallback(() => {
    setNeedsInfo(false);
    clearAll();
  }, [clearAll]);

  const toggleColumn = (key) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const busy = isFetching || referenceLoading;
  const anyFilterActive = hasActiveFilters || needsInfo;
  const showInitialSkeleton = loading && plots.length === 0;
  const showErrorState = !loading && error && plots.length === 0;
  const showEmptyState = !loading && !error && displayedPlots.length === 0;

  return (
    <div className="space-y-4">
      {/* Compact Clickable Summary Strip */}
      <div
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pd-text-muted)] tabular-nums"
        title={referenceError || undefined}
      >
        <button
          type="button"
          onClick={() => handleStatusSummaryClick('')}
          aria-pressed={query.status === ''}
          className={`rounded-[var(--pd-radius-sm)] px-1 py-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            query.status === ''
              ? 'font-semibold text-[var(--pd-text-primary)]'
              : 'hover:text-[var(--pd-text-primary)]'
          }`}
        >
          {totalPlots === null ? '—' : formatNumber(totalPlots)} plots
        </button>

        <span aria-hidden="true">·</span>

        <button
          type="button"
          onClick={() => handleStatusSummaryClick('Available')}
          aria-pressed={query.status === 'Available'}
          className={`rounded-[var(--pd-radius-sm)] px-1 py-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            query.status === 'Available'
              ? 'bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)]'
              : 'hover:text-[var(--pd-accent-primary)]'
          }`}
        >
          {availablePlots === null ? '—' : formatNumber(availablePlots)} available
        </button>

        {reservedPlots !== null && reservedPlots > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleStatusSummaryClick('Reserved')}
              aria-pressed={query.status === 'Reserved'}
              className={`rounded-[var(--pd-radius-sm)] px-1 py-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                query.status === 'Reserved'
                  ? 'bg-[var(--pd-warning-bg)] font-semibold text-[var(--pd-warning-text)]'
                  : 'hover:text-[var(--pd-warning)]'
              }`}
            >
              {formatNumber(reservedPlots)} reserved
            </button>
          </>
        )}

        <span aria-hidden="true">·</span>

        <button
          type="button"
          onClick={() => handleStatusSummaryClick('Sold')}
          aria-pressed={query.status === 'Sold'}
          className={`rounded-[var(--pd-radius-sm)] px-1 py-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            query.status === 'Sold'
              ? 'bg-[var(--pd-bg-subtle)] font-semibold text-[var(--pd-text-primary)]'
              : 'hover:text-[var(--pd-text-primary)]'
          }`}
        >
          {soldPlots === null ? '—' : formatNumber(soldPlots)} sold
        </button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border-strong)] bg-[var(--pd-accent-primary-tint)] px-4 py-3 text-xs text-[var(--pd-accent-primary)]"
        >
          <span className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{successMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded-[var(--pd-radius-sm)] p-0.5 transition hover:bg-[var(--pd-bg-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {error && plots.length > 0 && (
        <ErrorBanner
          title="Could not refresh plot inventory"
          message={`${error} Showing the last loaded results.`}
          onRetry={refresh}
        />
      )}

      <PlotFilters
        search={query.search}
        onSearchChange={setSearch}
        filters={query}
        onFiltersChange={setFilters}
        onClearAll={handleClearAll}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={anyFilterActive}
        projectOptions={projectOptions}
        projectCounts={projectCounts}
        totalPlots={totalPlots}
        categoryOptions={categoryOptions}
        needsInfo={needsInfo}
        onToggleNeedsInfo={handleToggleNeedsInfo}
        onRefresh={handleRefresh}
        onAddPlot={() => setAddOpen(true)}
        busy={busy}
      />

      <section
        ref={resultsRef}
        className="relative scroll-mt-16 rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)]"
      >
        {refreshing && (
          <div
            className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-[var(--pd-accent-primary-tint)]"
            aria-hidden="true"
          >
            <div className="h-full w-1/3 animate-pulse bg-[var(--pd-accent-primary)]" />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pd-border)] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <p className="text-xs font-semibold text-[var(--pd-text-primary)]">
              Plot records
            </p>
            <p className="text-[11px] text-[var(--pd-text-muted)] tabular-nums">
              {refreshing
                ? 'Updating results...'
                : lastUpdated
                  ? `Updated ${lastUpdated.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
            </p>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {/* Density Toggle */}
            <div
              role="group"
              aria-label="Row density"
              className="inline-flex items-center rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] p-0.5 text-[11px]"
            >
              <button
                type="button"
                onClick={() => setDensity('comfortable')}
                aria-pressed={density === 'comfortable'}
                className={`rounded-[var(--pd-radius-sm)] px-2 py-0.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  density === 'comfortable'
                    ? 'bg-[var(--pd-bg-surface)] text-[var(--pd-text-primary)] shadow-[var(--pd-shadow-subtle)]'
                    : 'text-[var(--pd-text-muted)] hover:text-[var(--pd-text-primary)]'
                }`}
              >
                Comfortable
              </button>
              <button
                type="button"
                onClick={() => setDensity('compact')}
                aria-pressed={density === 'compact'}
                className={`rounded-[var(--pd-radius-sm)] px-2 py-0.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  density === 'compact'
                    ? 'bg-[var(--pd-bg-surface)] text-[var(--pd-text-primary)] shadow-[var(--pd-shadow-subtle)]'
                    : 'text-[var(--pd-text-muted)] hover:text-[var(--pd-text-primary)]'
                }`}
              >
                Compact
              </button>
            </div>

            {/* Column Visibility Menu */}
            <div className="relative" ref={columnsMenuRef}>
              <button
                type="button"
                onClick={() => setColumnsMenuOpen((v) => !v)}
                aria-expanded={columnsMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                Columns
              </button>

              {columnsMenuOpen && (
                <div
                  role="menu"
                  aria-label="Toggle table columns"
                  className="absolute right-0 z-30 mt-1.5 w-44 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-1.5 shadow-[var(--pd-shadow-subtle)]"
                >
                  {PLOT_TABLE_COLUMNS.map((col) => (
                    <label
                      key={col.key}
                      className="flex cursor-pointer items-center gap-2 rounded-[var(--pd-radius-sm)] px-2 py-1.5 text-xs text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-canvas)]"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(visibleColumns[col.key])}
                        onChange={() => toggleColumn(col.key)}
                        className="h-3.5 w-3.5 rounded accent-[var(--pd-accent-primary)]"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {showInitialSkeleton && <PlotInventorySkeleton />}

        {showErrorState && (
          <SectionError
            title="Could not load plot inventory"
            message={error}
            onRetry={refresh}
            className="m-4"
          />
        )}

        {showEmptyState && (
          <div className="flex flex-col items-center justify-center px-4 py-10">
            {anyFilterActive ? (
              <>
                <EmptyState
                  icon={SearchX}
                  title="No plots match your filters"
                  description="Try a different plot number or clear some filters."
                />
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-primary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all filters
                </button>
              </>
            ) : (
              <>
                <EmptyState
                  icon={MapPin}
                  title="No plots in inventory"
                  description="Add your first plot to start building your portfolio."
                />
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Plot
                </button>
              </>
            )}
          </div>
        )}

        {displayedPlots.length > 0 && (
          <>
            <PlotTable
              plots={displayedPlots}
              sortBy={query.sortBy}
              sortOrder={query.sortOrder}
              onSort={handleSort}
              onView={handleViewPlot}
              density={density}
              visibleColumns={visibleColumns}
            />
            <PlotCards plots={displayedPlots} onView={handleViewPlot} />
            <PlotPagination
              pagination={pagination}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              hasActiveFilters={anyFilterActive}
              totalUnfiltered={totalPlots}
              onClearAll={handleClearAll}
            />
          </>
        )}
      </section>

      <AddPlotModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={handleCreated}
        projectOptions={projectOptions}
        categoryOptions={categoryOptions}
      />
    </div>
  );
}
