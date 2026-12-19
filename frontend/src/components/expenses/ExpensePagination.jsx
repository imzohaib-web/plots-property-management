import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { EXPENSE_PAGE_SIZE_OPTIONS } from '../../constants/expenseOptions';
import { formatNumber } from '../../utils/formatters';

function getPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) items.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) items.push(p);
  if (right < totalPages - 1) items.push('ellipsis-right');
  items.push(totalPages);

  return items;
}

function StyledPageSizeSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div className="relative inline-flex items-center gap-1.5" ref={containerRef}>
      <span className="text-xs text-[var(--pd-text-secondary)]">
        Rows per page
      </span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Rows per page: ${value}`}
        className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-md)] border border-[var(--pd-border-strong)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-primary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] tabular-nums"
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--pd-text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select rows per page"
          className="absolute bottom-full right-0 z-30 mb-1.5 w-20 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-1 shadow-[var(--pd-shadow-subtle)]"
        >
          {EXPENSE_PAGE_SIZE_OPTIONS.map((size) => {
            const selected = size === value;
            return (
              <li key={size} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(size);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[var(--pd-radius-sm)] px-2 py-1.5 text-xs tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    selected
                      ? 'bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)]'
                      : 'text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-canvas)]'
                  }`}
                >
                  <span>{size}</span>
                  {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ExpensePagination({
  pagination,
  onPageChange,
  onLimitChange,
  hasActiveFilters = false,
  totalUnfiltered = null,
  onClearAll,
}) {
  if (!pagination || pagination.total === 0) return null;

  const totalPages = Math.max(1, pagination.totalPages || 1);
  const currentPage = Math.min(pagination.page || 1, totalPages);
  const start = (currentPage - 1) * pagination.limit + 1;
  const end = Math.min(currentPage * pagination.limit, pagination.total);
  const pageItems = getPageItems(currentPage, totalPages);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft' && currentPage > 1) {
      event.preventDefault();
      onPageChange(currentPage - 1);
    } else if (event.key === 'ArrowRight' && currentPage < totalPages) {
      event.preventDefault();
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-b-[var(--pd-radius-xl)] border-t border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:sticky lg:bottom-0 lg:z-20">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--pd-text-secondary)] tabular-nums">
        {hasActiveFilters && totalUnfiltered !== null ? (
          <>
            <span>
              <strong className="font-semibold text-[var(--pd-text-primary)]">
                {formatNumber(pagination.total)}
              </strong>{' '}
              of{' '}
              <strong className="font-semibold text-[var(--pd-text-primary)]">
                {formatNumber(totalUnfiltered)}
              </strong>{' '}
              expenses match
            </span>
            {onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-[var(--pd-radius-sm)] font-medium text-[var(--pd-accent-primary)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                Clear filters
              </button>
            )}
          </>
        ) : (
          <span>
            Showing{' '}
            <strong className="font-semibold text-[var(--pd-text-primary)]">
              {formatNumber(start)}–{formatNumber(end)}
            </strong>{' '}
            of{' '}
            <strong className="font-semibold text-[var(--pd-text-primary)]">
              {formatNumber(pagination.total)}
            </strong>{' '}
            {pagination.total === 1 ? 'expense' : 'expenses'}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <StyledPageSizeSelect
          value={pagination.limit}
          onChange={onLimitChange}
        />

        <nav
          aria-label="Pagination"
          onKeyDown={handleKeyDown}
          className="flex items-center gap-1"
        >
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-disabled={currentPage <= 1}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          <div className="hidden items-center gap-1 sm:flex">
            {pageItems.map((item) => {
              if (typeof item !== 'number') {
                return (
                  <span
                    key={item}
                    className="px-1.5 text-xs text-[var(--pd-text-muted)]"
                    aria-hidden="true"
                  >
                    …
                  </span>
                );
              }

              const isCurrent = item === currentPage;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={`Page ${item}`}
                  className={`min-w-[28px] rounded-[var(--pd-radius-md)] px-2 py-1 text-xs font-medium tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    isCurrent
                      ? 'bg-[var(--pd-accent-primary)] font-semibold text-[var(--pd-text-on-hero)]'
                      : 'border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <span className="px-1.5 text-xs text-[var(--pd-text-secondary)] tabular-nums sm:hidden">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-disabled={currentPage >= totalPages}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </div>
  );
}
