import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const EMPTY_ANALYTICS_FILTERS = {
  category: '',
  startDate: '',
  endDate: '',
};

const CLOSED_FORM_STATE = {
  open: false,
  mode: 'create',
  expense: null,
};

export function ExpensesPage() {
  const {
    query,
    setSearch,
    setFilter,
    setPage,
    setLimit,
    setSort,
    clearAll,
    activeFilterCount,
    hasActiveFilters,
  } = useExpenseQueryState();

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

  const [analyticsFilters, setAnalyticsFilters] = useState(
    EMPTY_ANALYTICS_FILTERS
  );
  const analyticsParams = useMemo(() => {
    const params = {};
    if (analyticsFilters.category) params.category = analyticsFilters.category;
    if (analyticsFilters.startDate) params.startDate = analyticsFilters.startDate;
    if (analyticsFilters.endDate) params.endDate = analyticsFilters.endDate;
    return params;
  }, [analyticsFilters]);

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

  // If the URL points past the last available page (e.g. after deletion),
  // move back to the last valid page.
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

  const openAddModal = useCallback(() => {
    setViewExpenseId(null);
    setDeleteTarget(null);
    setFormState({ open: true, mode: 'create', expense: null });
  }, []);

  const openEditModal = useCallback((expense) => {
    if (!expense?._id) return;
    setViewExpenseId(null);
    setDeleteTarget(null);
    setFormState({ open: true, mode: 'edit', expense });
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
    (savedExpense, mode) => {
      const savedTitle = savedExpense?.title || 'Expense';
      setFormState(CLOSED_FORM_STATE);
      setSuccessMessage(
        mode === 'edit'
          ? `Expense "${savedTitle}" was updated successfully.`
          : `Expense "${savedTitle}" was added successfully.`
      );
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

  const handleAnalyticsFilterChange = useCallback((key, value) => {
    setAnalyticsFilters((current) => ({ ...current, [key]: value }));
  }, []);

  const clearAnalyticsFilters = useCallback(() => {
    setAnalyticsFilters(EMPTY_ANALYTICS_FILTERS);
  }, []);

  const showInitialSkeleton = loading && expenses.length === 0;
  const showErrorState = !loading && error && expenses.length === 0;
  const showEmptyState = !loading && !error && expenses.length === 0;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Office Expenses
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Track, record and manage your office operating expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-card transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${busy ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {busy ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Expense
          </button>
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

      {error && expenses.length > 0 && (
        <ErrorBanner
          title="Could not refresh office expenses"
          message={`${error} Showing the last loaded results.`}
          onRetry={refreshExpenses}
        />
      )}

      <ExpenseSummaryCards
        summary={summary}
        loading={summaryLoading}
        error={summaryError}
        onRetry={refreshSummary}
      />

      <ExpenseFilters
        search={query.search}
        onSearchChange={setSearch}
        filters={query}
        onFilterChange={setFilter}
        onClearAll={clearAll}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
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
          <p className="text-xs font-semibold text-slate-700">Expense records</p>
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
          <div className="flex flex-col items-center justify-center px-4 py-10">
            {hasActiveFilters ? (
              <>
                <EmptyState
                  icon={SearchX}
                  title="No expenses match your search"
                  description="Try a different keyword or adjust your filters."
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
                  icon={Receipt}
                  title="No office expenses recorded"
                  description="Add your first expense to start tracking office spending."
                />
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Expense
                </button>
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
              onLimitChange={setLimit}
            />
          </>
        )}
      </section>

      <ExpenseAnalyticsSection
        filters={analyticsFilters}
        onFilterChange={handleAnalyticsFilterChange}
        onClearFilters={clearAnalyticsFilters}
        data={analytics}
        loading={analyticsLoading}
        refreshing={analyticsRefreshing}
        error={analyticsError}
        onRetry={refreshAnalytics}
      />

      <ExpenseFormModal
        open={formState.open}
        mode={formState.mode}
        expense={formState.expense}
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
