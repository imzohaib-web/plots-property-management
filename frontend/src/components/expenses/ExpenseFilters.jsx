import React, { useEffect, useState } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  UNSPECIFIED_PAYMENT_TOKEN,
} from '../../constants/expenseOptions';
import { formatNumber } from '../../utils/formatters';
import { getActivePeriodLabel } from './PeriodControl';

const labelClass =
  'mb-1.5 block text-[11px] font-medium text-[var(--pd-text-secondary)]';
const inputClass =
  'w-full rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs text-[var(--pd-text-primary)] transition placeholder:text-[var(--pd-text-muted)] focus:border-[var(--pd-accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pd-focus-ring)]/20';

export function ExpenseFilters({
  search,
  onSearchChange,
  filters,
  onFilterChange,
  onClearPeriod,
  onClearAll,
  hasActiveFilters,
}) {
  const [searchInput, setSearchInput] = useState(search);
  const advancedCount = [
    filters.paymentMethod,
    filters.minAmount,
    filters.maxAmount,
  ].filter((v) => v !== '').length;
  const [isOpen, setIsOpen] = useState(false);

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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    onSearchChange(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    onSearchChange('');
  };

  const activeChips = [];
  if (search) {
    activeChips.push({
      key: 'search',
      label: `Search: "${search}"`,
      onRemove: handleClearSearch,
    });
  }
  if (filters.startDate || filters.endDate) {
    activeChips.push({
      key: 'period',
      label: `Period: ${getActivePeriodLabel(filters.startDate, filters.endDate)}`,
      onRemove: onClearPeriod,
    });
  }
  if (filters.category) {
    activeChips.push({
      key: 'category',
      label: `Category: ${filters.category}`,
      onRemove: () => onFilterChange('category', ''),
    });
  }
  if (filters.paymentMethod) {
    activeChips.push({
      key: 'paymentMethod',
      label: `Method: ${
        filters.paymentMethod === UNSPECIFIED_PAYMENT_TOKEN
          ? 'Not specified'
          : filters.paymentMethod
      }`,
      onRemove: () => onFilterChange('paymentMethod', ''),
    });
  }
  if (filters.minAmount !== '') {
    activeChips.push({
      key: 'minAmount',
      label: `Min: PKR ${formatNumber(filters.minAmount)}`,
      onRemove: () => onFilterChange('minAmount', ''),
    });
  }
  if (filters.maxAmount !== '') {
    activeChips.push({
      key: 'maxAmount',
      label: `Max: PKR ${formatNumber(filters.maxAmount)}`,
      onRemove: () => onFilterChange('maxAmount', ''),
    });
  }

  return (
    <div className="space-y-3">
      {/* Flat Toolbar Row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1 sm:max-w-md">
          <label htmlFor="expense-search" className="sr-only">
            Search expenses
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-text-muted)]"
            aria-hidden="true"
          />
          <input
            id="expense-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title, description, receipt, paid to, or notes..."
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
            onClick={() => setIsOpen((current) => !current)}
            aria-expanded={isOpen}
            aria-controls="advanced-expense-filters"
            className={`inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1 ${
              isOpen || advancedCount > 0
                ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
                : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
            {advancedCount > 0 && (
              <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--pd-accent-primary)] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[var(--pd-text-on-hero)] tabular-nums">
                {advancedCount}
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Category Quick Chips */}
      <div
        role="group"
        aria-label="Filter by expense category"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => onFilterChange('category', '')}
          aria-pressed={filters.category === ''}
          className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
            filters.category === ''
              ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
              : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
          }`}
        >
          All categories
        </button>

        {EXPENSE_CATEGORIES.map((category) => {
          const active = filters.category === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onFilterChange('category', active ? '' : category)}
              aria-pressed={active}
              className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                active
                  ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
                  : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Removable Active Filter Chips */}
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
                aria-label={`Remove ${chip.label}`}
                className="rounded-full p-0.5 text-[var(--pd-text-muted)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}

          <button
            type="button"
            onClick={onClearAll}
            className="rounded-[var(--pd-radius-md)] px-2 py-1 text-[11px] font-medium text-[var(--pd-accent-primary)] transition hover:bg-[var(--pd-accent-primary-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Expandable Payment Method & Amount Panel */}
      {isOpen && (
        <section
          id="advanced-expense-filters"
          aria-label="Payment method and amount filters"
          className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="filter-expense-payment-method" className={labelClass}>
                Payment method
              </label>
              <select
                id="filter-expense-payment-method"
                value={filters.paymentMethod}
                onChange={(event) =>
                  onFilterChange('paymentMethod', event.target.value)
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
                  onFilterChange('minAmount', event.target.value)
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
                  onFilterChange('maxAmount', event.target.value)
                }
                placeholder="e.g. 100000"
                className={inputClass}
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
