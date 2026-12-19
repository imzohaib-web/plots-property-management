import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  SearchX,
  X,
} from 'lucide-react';
import { usePlotQueryState } from '../hooks/usePlotQueryState';
import { usePlotsData } from '../hooks/usePlotsData';
import { usePlotReferenceData } from '../hooks/usePlotReferenceData';
import { PlotFilters } from '../components/plots/PlotFilters';
import { PlotTable } from '../components/plots/PlotTable';
import { PlotCards } from '../components/plots/PlotCards';
import { PlotPagination } from '../components/plots/PlotPagination';
import { PlotInventorySkeleton } from '../components/plots/PlotInventorySkeleton';
import { AddPlotModal } from '../components/plots/AddPlotModal';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SectionError } from '../components/common/SectionError';
import { EmptyState } from '../components/common/EmptyState';
import { formatNumber } from '../utils/formatters';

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
  const resultsRef = useRef(null);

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

  const busy = isFetching || referenceLoading;
  const showInitialSkeleton = loading && plots.length === 0;
  const showErrorState = !loading && error && plots.length === 0;
  const showEmptyState = !loading && !error && plots.length === 0;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Plot Inventory
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage and search your property portfolio.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
          <div
            className="flex items-center gap-2"
            title={referenceError || undefined}
          >
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-card">
              <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-slate-500">Total</span>
              {referenceLoading && totalPlots === null ? (
                <span className="inline-block h-3.5 w-8 animate-pulse rounded bg-slate-200" />
              ) : (
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totalPlots === null ? '—' : formatNumber(totalPlots)}
                </span>
              )}
            </div>
            <div
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-card"
              title={referenceError || undefined}
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              <span className="text-slate-500">Available</span>
              {referenceLoading && availablePlots === null ? (
                <span className="inline-block h-3.5 w-8 animate-pulse rounded bg-slate-200" />
              ) : (
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {availablePlots === null ? '—' : formatNumber(availablePlots)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-card transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-slate-500 ${
                  busy ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              {busy ? 'Refreshing...' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Plot
            </button>
          </div>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-800"
        >
          <span className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span className="font-medium">{successMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded p-0.5 text-emerald-600 transition hover:bg-emerald-100 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
        onClearAll={clearAll}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
        projectOptions={projectOptions}
        categoryOptions={categoryOptions}
      />

      <section
        ref={resultsRef}
        className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
      >
        {refreshing && (
          <div
            className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-indigo-100"
            aria-hidden="true"
          >
            <div className="h-full w-1/3 animate-pulse bg-indigo-500" />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5">
          <p className="text-xs font-semibold text-slate-700">Plot records</p>
          <p className="text-[11px] text-slate-400 tabular-nums">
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
            {hasActiveFilters ? (
              <>
                <EmptyState
                  icon={SearchX}
                  title="No plots match your search"
                  description="Try a different plot number or adjust your filters."
                />
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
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
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Plot
                </button>
              </>
            )}
          </div>
        )}

        {plots.length > 0 && (
          <>
            <PlotTable
              plots={plots}
              sortBy={query.sortBy}
              sortOrder={query.sortOrder}
              onSort={handleSort}
              onView={handleViewPlot}
            />
            <PlotCards plots={plots} onView={handleViewPlot} />
            <PlotPagination
              pagination={pagination}
              onPageChange={handlePageChange}
              onLimitChange={setLimit}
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
