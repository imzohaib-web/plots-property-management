import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_EXPENSE_PAGE_SIZE,
  DEFAULT_EXPENSE_SORT_BY,
  DEFAULT_EXPENSE_SORT_ORDER,
  EXPENSE_CATEGORIES,
  EXPENSE_FILTER_KEYS,
  EXPENSE_PAGE_SIZE_OPTIONS,
  EXPENSE_SORTABLE_FIELDS,
  PAYMENT_METHODS,
  UNSPECIFIED_PAYMENT_TOKEN,
} from '../constants/expenseOptions';

function parsePage(rawPage) {
  const numeric = Number(rawPage);
  return Number.isInteger(numeric) && numeric > 0 ? numeric : 1;
}

function parseLimit(rawLimit) {
  const numeric = Number(rawLimit);
  return EXPENSE_PAGE_SIZE_OPTIONS.includes(numeric)
    ? numeric
    : DEFAULT_EXPENSE_PAGE_SIZE;
}

function parseSortBy(rawSortBy) {
  return EXPENSE_SORTABLE_FIELDS.has(rawSortBy)
    ? rawSortBy
    : DEFAULT_EXPENSE_SORT_BY;
}

function parseSortOrder(rawSortOrder) {
  return rawSortOrder === 'asc' ? 'asc' : DEFAULT_EXPENSE_SORT_ORDER;
}

function parseCategory(rawCategory) {
  return EXPENSE_CATEGORIES.includes(rawCategory) ? rawCategory : '';
}

function parsePaymentMethod(rawMethod) {
  return PAYMENT_METHODS.includes(rawMethod) ||
    rawMethod === UNSPECIFIED_PAYMENT_TOKEN
    ? rawMethod
    : '';
}

function parseDate(rawDate) {
  return typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : '';
}

function parseAmount(rawAmount) {
  if (rawAmount === null || rawAmount === '') return '';
  const trimmed = String(rawAmount).trim();
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric < 0) return '';
  return trimmed;
}

/**
 * Keeps expense search, filters, sorting, page size, and pagination in the URL
 * so the view survives navigation away and back to the expenses page.
 */
export function useExpenseQueryState() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsRef = useRef(searchParams);
  const pendingParamsRef = useRef(null);
  searchParamsRef.current = searchParams;

  // Clear the pending buffer once the router commits it, or if navigation
  // changes the URL externally (back/forward, link click, reload).
  useEffect(() => {
    const pending = pendingParamsRef.current;
    if (!pending) return;
    if (pending.toString() === searchParams.toString()) {
      pendingParamsRef.current = null;
    }
  }, [searchParams]);

  const query = useMemo(
    () => ({
      search: (searchParams.get('search') || '').trim(),
      category: parseCategory(searchParams.get('category')),
      paymentMethod: parsePaymentMethod(searchParams.get('paymentMethod')),
      minAmount: parseAmount(searchParams.get('minAmount')),
      maxAmount: parseAmount(searchParams.get('maxAmount')),
      startDate: parseDate(searchParams.get('startDate')),
      endDate: parseDate(searchParams.get('endDate')),
      page: parsePage(searchParams.get('page')),
      limit: parseLimit(searchParams.get('limit')),
      sortBy: parseSortBy(searchParams.get('sortBy')),
      sortOrder: parseSortOrder(searchParams.get('sortOrder')),
    }),
    [searchParams]
  );

  const updateParams = useCallback(
    (changes, { resetPage = false } = {}) => {
      // Build on the latest pending params so rapid successive updates (e.g.
      // filling min then max amount) never overwrite each other while a router
      // navigation transition is still in flight.
      const next = new URLSearchParams(
        pendingParamsRef.current ?? searchParamsRef.current
      );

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
      if (next.get('limit') === String(DEFAULT_EXPENSE_PAGE_SIZE)) {
        next.delete('limit');
      }
      if (next.get('sortBy') === DEFAULT_EXPENSE_SORT_BY) {
        next.delete('sortBy');
      }
      if (next.get('sortOrder') === DEFAULT_EXPENSE_SORT_ORDER) {
        next.delete('sortOrder');
      }

      pendingParamsRef.current = next;
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  const setSearch = useCallback(
    (value) => {
      updateParams({ search: String(value || '').trim() }, { resetPage: true });
    },
    [updateParams]
  );

  const setFilter = useCallback(
    (key, value) => {
      if (!EXPENSE_FILTER_KEYS.includes(key)) return;
      updateParams({ [key]: value ?? '' }, { resetPage: true });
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
      category: '',
      paymentMethod: '',
      minAmount: '',
      maxAmount: '',
      startDate: '',
      endDate: '',
      page: '',
    });
  }, [updateParams]);

  const activeFilterCount = EXPENSE_FILTER_KEYS.filter(
    (key) => query[key] !== ''
  ).length;

  return {
    query,
    setSearch,
    setFilter,
    setPage,
    setLimit,
    setSort,
    clearAll,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0 || query.search !== '',
  };
}
