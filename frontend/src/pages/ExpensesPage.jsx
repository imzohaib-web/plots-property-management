import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Plus,
  Receipt,
  RefreshCw,
  SearchX,
  X,
} from 'lucide-react';
import { useExpenseQueryState } from '../hooks/useExpenseQueryState';
import { useExpensesData } from '../hooks/useExpensesData';
import { useExpenseSummary } from '../hooks/useExpenseSummary';
import { useExpenseAnalytics } from '../hooks/useExpenseAnalytics';
import { PeriodControl } from '../components/expenses/PeriodControl';
import { ExpenseSummaryCards } from '../components/expenses/ExpenseSummaryCards';
import { ExpenseFilters } from '../components/expenses/ExpenseFilters';
import { ExpenseTable } from '../components/expenses/ExpenseTable';
import { ExpenseCards } from '../components/expenses/ExpenseCards';
import { ExpensePagination } from '../components/expenses/ExpensePagination';
import { ExpenseSkeleton } from '../components/expenses/ExpenseSkeleton';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal';
import { ExpenseDetailsModal } from '../components/expenses/ExpenseDetailsModal';
import { DeleteExpenseModal } from '../components/expenses/DeleteExpenseModal';
import { ExpenseAnalyticsSection } from '../components/expenses/ExpenseAnalyticsSection';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SectionError } from '../components/common/SectionError';
import { EmptyState } from '../components/common/EmptyState';

const PAGE_SIZE_STORAGE_KEY = 'pd_expenses_page_size';
const DEFAULT_EXPENSES_PAGE_SIZE = 25;

const QUICK_START_CATEGORIES = [
  { label: 'Rent', category: 'Office Rent' },
  { label: 'Utilities', category: 'Electricity' },
  { label: 'Salaries', category: 'Staff Salaries' },
  { label: 'Marketing', category: 'Miscellaneous' },
  { label: 'Stationery', category: 'Stationery' },
  { label: 'Maintenance', category: 'Maintenance' },
];

function loadPageSize() {
  try {
    const saved = Number(localStorage.getItem(PAGE_SIZE_STORAGE_KEY));
    return [10, 25, 50, 100].includes(saved) ? saved : DEFAULT_EXPENSES_PAGE_SIZE;
  } catch {
    return DEFAULT_EXPENSES_PAGE_SIZE;
  }
}

function buildExpenseQueryParams(query) {
  const params = {
    page: query.page,
    limit: query.limit,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };

  if (query.search) params.search = query.search;
  if (query.category) params.category = query.category;
  if (query.paymentMethod) params.paymentMethod = query.paymentMethod;
  if (query.minAmount !== '') params.minAmount = query.minAmount;
  if (query.maxAmount !== '') params.maxAmount = query.maxAmount;
  if (query.startDate) params.startDate = query.startDate;
  if (query.endDate) params.endDate = query.endDate;

  return params;
}

const CLOSED_FORM_STATE = {
  open: false,
  mode: 'create',
  expense: null,
  initialCategory: '',
};

export function ExpensesPage() {
  const location = useLocation();
  const {
    query,
    setSearch,
    setFilter,
    setPage,
    setLimit,
    setSort,
    clearAll,
    hasActiveFilters,
  } = useExpenseQueryState();

  const initializedLimitRef = useRef(false);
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

  const apiParams = useMemo(() => buildExpenseQueryParams(query), [query]);

  const {
    expenses,
    pagination,
    loading,
    refreshing,
    isFetching,
    error,
    lastUpdated,
    refresh: refreshExpenses,
  } = useExpensesData(apiParams);

  const {
    summary,
    loading: summaryLoading,
    refreshing: summaryRefreshing,
    error: summaryError,
    refresh: refreshSummary,
  } = useExpenseSummary();

  // Global period control drives summary, list AND analytics
  const analyticsParams = useMemo(() => {
    const params = {};
    if (query.category) params.category = query.category;
    if (query.startDate) params.startDate = query.startDate;
    if (query.endDate) params.endDate = query.endDate;
    return params;
  }, [query.category, query.startDate, query.endDate]);

  const {
    analytics,
    loading: analyticsLoading,
    refreshing: analyticsRefreshing,
    error: analyticsError,
    refresh: refreshAnalytics,
  } = useExpenseAnalytics(analyticsParams);

  const [formState, setFormState] = useState(CLOSED_FORM_STATE);
  const [viewExpenseId, setViewExpenseId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const resultsRef = useRef(null);

  const busy =
    isFetching ||
    summaryLoading ||
    summaryRefreshing ||
    analyticsLoading ||
    analyticsRefreshing;

  const handleRefresh = useCallback(() => {
    refreshExpenses();
    refreshSummary();
    refreshAnalytics();
  }, [refreshExpenses, refreshSummary, refreshAnalytics]);

  const handlePeriodChange = useCallback(
    ({ startDate, endDate }) => {
      setFilter('startDate', startDate);
      setFilter('endDate', endDate);
    },
    [setFilter]
  );

  const handleClearPeriod = useCallback(() => {
    setFilter('startDate', '');
    setFilter('endDate', '');
  }, [setFilter]);

  useEffect(() => {
    if (!pagination || pagination.total === 0) return;
    const totalPages = Math.max(1, pagination.totalPages || 1);
    if (query.page > totalPages) {
      setPage(totalPages);
    }
  }, [pagination, query.page, setPage]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const openAddModal = useCallback((initialCategory = '') => {
    setViewExpenseId(null);
    setDeleteTarget(null);
    setFormState({
      open: true,
      mode: 'create',
      expense: null,
      initialCategory: typeof initialCategory === 'string' ? initialCategory : '',
    });
  }, []);

  const openEditModal = useCallback((expense) => {
    if (!expense?._id) return;
    setViewExpenseId(null);
    setDeleteTarget(null);
    setFormState({
      open: true,
      mode: 'edit',
      expense,
      initialCategory: '',
    });
  }, []);

  const openDetailsModal = useCallback((expense) => {
    if (!expense?._id) return;
    setFormState(CLOSED_FORM_STATE);
    setDeleteTarget(null);
    setViewExpenseId(expense._id);
  }, []);

  const openDeleteModal = useCallback((expense) => {
    if (!expense?._id) return;
    setFormState(CLOSED_FORM_STATE);
    setViewExpenseId(null);
    setDeleteTarget(expense);
  }, []);

  const closeFormModal = useCallback(() => {
    setFormState(CLOSED_FORM_STATE);
  }, []);

  const handleSaved = useCallback(
    (savedExpense, mode, options = {}) => {
      const savedTitle = savedExpense?.title || 'Expense';
      if (!options.keepOpen) {
        setFormState(CLOSED_FORM_STATE);
        setSuccessMessage(
          mode === 'edit'
            ? `Expense "${savedTitle}" was updated successfully.`
            : `Expense "${savedTitle}" was added successfully.`
        );
      }
      refreshExpenses();
      refreshSummary();
      refreshAnalytics();
    },
    [refreshExpenses, refreshSummary, refreshAnalytics]
  );

  const handleDeleted = useCallback(
    (deletedExpense) => {
      const deletedTitle = deletedExpense?.title || 'Expense';
      setDeleteTarget(null);
      setSuccessMessage(`Expense "${deletedTitle}" was deleted.`);

      if (expenses.length === 1 && query.page > 1) {
        setPage(query.page - 1);
      } else {
        refreshExpenses();
      }
      refreshSummary();
      refreshAnalytics();
    },
    [
      expenses.length,
      query.page,
      setPage,
      refreshExpenses,
      refreshSummary,
      refreshAnalytics,
    ]
  );

  const handleSort = useCallback(
    (field) => {
      if (query.sortBy === field) {
        setSort(field, query.sortOrder === 'asc' ? 'desc' : 'asc');
        return;
      }
      setSort(field, 'desc');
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

  const showInitialSkeleton = loading && expenses.length === 0;
  const showErrorState = !loading && error && expenses.length === 0;
  const showEmptyState = !loading && !error && expenses.length === 0;
  const isFirstRunEmpty = showEmptyState && !hasActiveFilters;

  return (
    <div className="space-y-5">
      {/* Top Action Bar (Global Period Control + Refresh + Add Expense) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodControl
          startDate={query.startDate}
          endDate={query.endDate}
          onChange={handlePeriodChange}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                busy ? 'animate-spin motion-reduce:animate-none' : ''
              }`}
              aria-hidden="true"
            />
            {busy ? 'Refreshing...' : 'Refresh'}
          </button>

          {!isFirstRunEmpty && (
            <button
              type="button"
              onClick={() => openAddModal('')}
              className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Expense
            </button>
          )}
        </div>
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

      {error && expenses.length > 0 && (
        <ErrorBanner
          title="Could not refresh office expenses"
          message={`${error} Showing the last loaded results.`}
          onRetry={refreshExpenses}
        />
      )}

      {/* Hero Summary + 3 Hairline Stats */}
      <ExpenseSummaryCards
        analytics={analytics}
        summary={summary}
        startDate={query.startDate}
        endDate={query.endDate}
        loading={analyticsLoading && summaryLoading}
        error={analyticsError || summaryError}
        onRetry={handleRefresh}
      />

      {/* Flat Toolbar & Quick Category Filters (hidden only on true first-run empty state) */}
      {!isFirstRunEmpty && (
        <ExpenseFilters
          search={query.search}
          onSearchChange={setSearch}
          filters={query}
          onFilterChange={setFilter}
          onClearPeriod={handleClearPeriod}
          onClearAll={clearAll}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      {/* Expense Records Ledger */}
      <section
        ref={resultsRef}
        className="relative scroll-mt-16 rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--pd-border)] px-4 py-2.5">
          <p className="text-xs font-semibold text-[var(--pd-text-primary)]">
            Expense records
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

        {showInitialSkeleton && <ExpenseSkeleton />}

        {showErrorState && (
          <SectionError
            title="Could not load office expenses"
            message={error}
            onRetry={refreshExpenses}
            className="m-4"
          />
        )}

        {showEmptyState && (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            {hasActiveFilters ? (
              <>
                <EmptyState
                  icon={SearchX}
                  title="No expenses match your filters"
                  description="Try a different keyword, category, or reporting period."
                  className="py-4"
                />
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-primary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear all filters
                </button>
              </>
            ) : (
              <>
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] text-[var(--pd-text-muted)]">
                  <Receipt className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-[var(--pd-text-primary)]">
                  No office expenses recorded yet
                </h2>
                <p className="mt-1 max-w-sm text-xs text-[var(--pd-text-muted)]">
                  Track rent, utilities, salaries, and day-to-day office spending in one ledger.
                </p>

                <button
                  type="button"
                  onClick={() => openAddModal('')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Expense
                </button>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="mr-1 text-[11px] text-[var(--pd-text-muted)]">
                    Quick start:
                  </span>
                  {QUICK_START_CATEGORIES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => openAddModal(item.category)}
                      className="rounded-full border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--pd-text-secondary)] transition hover:border-[var(--pd-accent-primary)] hover:bg-[var(--pd-accent-primary-tint)] hover:text-[var(--pd-accent-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {expenses.length > 0 && (
          <>
            <ExpenseTable
              expenses={expenses}
              sortBy={query.sortBy}
              sortOrder={query.sortOrder}
              onSort={handleSort}
              onView={openDetailsModal}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
            />
            <ExpenseCards
              expenses={expenses}
              onView={openDetailsModal}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
            />
            <ExpensePagination
              pagination={pagination}
              onPageChange={handlePageChange}
              onLimitChange={handleLimitChange}
              hasActiveFilters={hasActiveFilters}
              totalUnfiltered={summary?.totalCount ?? null}
              onClearAll={clearAll}
            />
          </>
        )}
      </section>

      {/* Insights (hidden on first-run empty state) */}
      {!isFirstRunEmpty && (
        <ExpenseAnalyticsSection
          data={analytics}
          loading={analyticsLoading}
          error={analyticsError}
          onRetry={refreshAnalytics}
        />
      )}

      <ExpenseFormModal
        open={formState.open}
        mode={formState.mode}
        expense={formState.expense}
        initialCategory={formState.initialCategory}
        onClose={closeFormModal}
        onSaved={handleSaved}
      />

      <ExpenseDetailsModal
        open={Boolean(viewExpenseId)}
        expenseId={viewExpenseId}
        onClose={() => setViewExpenseId(null)}
      />

      <DeleteExpenseModal
        open={Boolean(deleteTarget)}
        expense={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
