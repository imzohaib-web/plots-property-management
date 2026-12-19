import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AREA_TYPES, PLOT_STATUSES } from '../../constants/plotOptions';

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

const labelClass = 'mb-1.5 block text-[11px] font-medium text-slate-600';
const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function PlotFilters({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  onClearAll,
  activeFilterCount,
  hasActiveFilters,
  projectOptions = [],
  categoryOptions = [],
}) {
  const [searchInput, setSearchInput] = useState(search);
  const [values, setValues] = useState(() => pickFilters(filters));
  const lastSentFiltersRef = useRef(pickFilters(filters));
  const [isOpen, setIsOpen] = useState(activeFilterCount > 0);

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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    onSearchChange(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    onSearchChange('');
  };

  const selectedProjectMissing =
    values.projectId !== '' &&
    values.projectId !== 'unspecified' &&
    !projectOptions.some((project) => project.id === values.projectId);

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1">
          <label htmlFor="plot-search" className="sr-only">
            Search plots by plot number
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="plot-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by plot number (e.g. G-290, 83)..."
            autoComplete="off"
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            aria-expanded={isOpen}
            aria-controls="advanced-plot-filters"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${
              isOpen || activeFilterCount > 0
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div
          id="advanced-plot-filters"
          className="border-t border-slate-100 bg-slate-50/40 p-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-project" className={labelClass}>
                Project
              </label>
              <select
                id="filter-project"
                value={values.projectId}
                onChange={(event) => handleFilterInput('projectId', event.target.value)}
                className={inputClass}
              >
                <option value="">All projects</option>
                <option value="unspecified">Unspecified</option>
                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
                {selectedProjectMissing && (
                  <option value={values.projectId}>Selected project</option>
                )}
              </select>
            </div>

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
                onChange={(event) => handleFilterInput('sizeMarla', event.target.value)}
                placeholder="Exact size"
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
                onChange={(event) => handleFilterInput('areaType', event.target.value)}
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
                onChange={(event) => handleFilterInput('category', event.target.value)}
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
                onChange={(event) => handleFilterInput('roadWidth', event.target.value)}
                placeholder="Exact width"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-status" className={labelClass}>
                Status
              </label>
              <select
                id="filter-status"
                value={values.status}
                onChange={(event) => handleFilterInput('status', event.target.value)}
                className={inputClass}
              >
                <option value="">All statuses</option>
                {PLOT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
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
                onChange={(event) => handleFilterInput('minPrice', event.target.value)}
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
                onChange={(event) => handleFilterInput('maxPrice', event.target.value)}
                placeholder="e.g. 25000000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200/70 pt-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>Filters are applied on the server. Blank fields are ignored.</p>
            <p>
              Use <span className="font-medium text-slate-600">Unspecified</span> to
              find plots with missing project, area type, or other optional values.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
