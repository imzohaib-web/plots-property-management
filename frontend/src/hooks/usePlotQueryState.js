import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT_BY,
  DEFAULT_SORT_ORDER,
  FILTER_PARAM_MAP,
  PAGE_SIZE_OPTIONS,
  SORTABLE_FIELDS,
} from '../constants/plotOptions';

function parsePage(rawPage) {
  const numeric = Number(rawPage);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : 1;
}

function parseLimit(rawLimit) {
  const numeric = Number(rawLimit);
  return PAGE_SIZE_OPTIONS.includes(numeric) ? numeric : DEFAULT_PAGE_SIZE;
}

function parseSortBy(rawSortBy) {
  return SORTABLE_FIELDS.has(rawSortBy) ? rawSortBy : DEFAULT_SORT_BY;
}

function parseSortOrder(rawSortOrder) {
  return rawSortOrder === 'asc' ? 'asc' : DEFAULT_SORT_ORDER;
}

const ADVANCED_FILTER_KEYS = [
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

/**
 * Keeps plot search, filters, pagination, and sorting in the URL so the
 * seller can navigate away and return without losing their working view.
 */
export function usePlotQueryState() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      projectId: searchParams.get('project') || '',
      block: searchParams.get('block') || '',
      sector: searchParams.get('sector') || '',
      sizeMarla: searchParams.get('size') || '',
      areaType: searchParams.get('areaType') || '',
      category: searchParams.get('category') || '',
      roadWidth: searchParams.get('roadWidth') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      status: searchParams.get('status') || '',
      page: parsePage(searchParams.get('page')),
      limit: parseLimit(searchParams.get('limit')),
      sortBy: parseSortBy(searchParams.get('sortBy')),
      sortOrder: parseSortOrder(searchParams.get('sortOrder')),
    }),
    [searchParams]
  );

  const updateParams = useCallback(
    (changes, { resetPage = false } = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);

          Object.entries(changes).forEach(([key, value]) => {
            if (value === '' || value === null || value === undefined) {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });

          if (resetPage) {
            next.delete('page');
          }

          // Keep the URL clean by removing values that equal defaults.
          if (next.get('page') === '1') next.delete('page');
          if (next.get('limit') === String(DEFAULT_PAGE_SIZE)) next.delete('limit');
          if (next.get('sortBy') === DEFAULT_SORT_BY) next.delete('sortBy');
          if (next.get('sortOrder') === DEFAULT_SORT_ORDER) next.delete('sortOrder');

          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setSearch = useCallback(
    (value) => {
      updateParams({ search: value.trim() }, { resetPage: true });
    },
    [updateParams]
  );

  const setFilters = useCallback(
    (nextFilters) => {
      const changes = ADVANCED_FILTER_KEYS.reduce((accumulator, key) => {
        const paramKey = FILTER_PARAM_MAP[key] || key;
        accumulator[paramKey] = nextFilters?.[key] ?? '';
        return accumulator;
      }, {});
      updateParams(changes, { resetPage: true });
    },
    [updateParams]
  );

  const setPage = useCallback(
    (page) => {
      updateParams({ page: page <= 1 ? '' : page });
    },
    [updateParams]
  );

  const setLimit = useCallback(
    (limit) => {
      updateParams({ limit, page: '' });
    },
    [updateParams]
  );

  const setSort = useCallback(
    (sortBy, sortOrder) => {
      updateParams({ sortBy, sortOrder }, { resetPage: true });
    },
    [updateParams]
  );

  const clearAll = useCallback(() => {
    updateParams({
      search: '',
      project: '',
      block: '',
      sector: '',
      size: '',
      areaType: '',
      category: '',
      roadWidth: '',
      minPrice: '',
      maxPrice: '',
      status: '',
      page: '',
    });
  }, [updateParams]);

  const activeFilterCount = ADVANCED_FILTER_KEYS.filter(
    (key) => query[key] !== ''
  ).length;

  return {
    query,
    setSearch,
    setFilters,
    setPage,
    setLimit,
    setSort,
    clearAll,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0 || query.search !== '',
  };
}
