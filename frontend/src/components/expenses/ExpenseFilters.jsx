import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  UNSPECIFIED_PAYMENT_TOKEN,
} from '../../constants/expenseOptions';

const labelClass = 'mb-1.5 block text-[11px] font-medium text-slate-600';
const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function ExpenseFilters({
  search,
  onSearchChange,
  filters,
  onFilterChange,
  onClearAll,
  activeFilterCount,
  hasActiveFilters,
}) {
  const [searchInput, setSearchInput] = useState(search);
  const [isOpen, setIsOpen] = useState(activeFilterCount > 0);

  // Keep the local input in sync when the URL changes (clear, back/forward).
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Debounce typing so an API request is not fired on every keystroke.
  useEffect(() => {
    if (searchInput.trim() === search) return undefined;

    const timer = setTimeout(() => {
      onSearchChange(searchInput);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, search, onSearchChange]);

  const handleFilterInput = (key, value) => {
    onFilterChange(key, value);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    onSearchChange(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    onSearchChange('');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1">
          <label htmlFor="expense-search" className="sr-only">
            Search expenses
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="expense-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title, description, receipt, paid to, or notes..."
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
            aria-controls="advanced-expense-filters"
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
          id="advanced-expense-filters"
          className="border-t border-slate-100 bg-slate-50/40 p-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="filter-expense-category" className={labelClass}>
                Category
              </label>
              <select
                id="filter-expense-category"
                value={filters.category}
                onChange={(event) =>
                  handleFilterInput('category', event.target.value)
                }
                className={inputClass}
              >
                <option value="">All categories</option>
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-expense-payment-method" className={labelClass}>
                Payment method
              </label>
              <select
                id="filter-expense-payment-method"
                value={filters.paymentMethod}
                onChange={(event) =>
                  handleFilterInput('paymentMethod', event.target.value)
                }
                className={inputClass}
              >
                <option value="">All payment methods</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
                <option value={UNSPECIFIED_PAYMENT_TOKEN}>Not specified</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-expense-start-date" className={labelClass}>
                Start date
              </label>
              <input
                id="filter-expense-start-date"
                type="date"
                value={filters.startDate}
                onChange={(event) =>
                  handleFilterInput('startDate', event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-expense-end-date" className={labelClass}>
                End date
              </label>
              <input
                id="filter-expense-end-date"
                type="date"
                value={filters.endDate}
                onChange={(event) =>
                  handleFilterInput('endDate', event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-expense-min-amount" className={labelClass}>
                Minimum amount (PKR)
              </label>
              <input
                id="filter-expense-min-amount"
                type="number"
                min="0"
                step="100"
                inputMode="decimal"
                value={filters.minAmount}
                onChange={(event) =>
                  handleFilterInput('minAmount', event.target.value)
                }
                placeholder="e.g. 5000"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="filter-expense-max-amount" className={labelClass}>
                Maximum amount (PKR)
              </label>
              <input
                id="filter-expense-max-amount"
                type="number"
                min="0"
                step="100"
                inputMode="decimal"
                value={filters.maxAmount}
                onChange={(event) =>
                  handleFilterInput('maxAmount', event.target.value)
                }
                placeholder="e.g. 100000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200/70 pt-3 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>Filters are applied on the server. Blank fields are ignored.</p>
            <p>Date ranges are inclusive from the start date through the end date.</p>
          </div>
        </div>
      )}
    </section>
  );
}
