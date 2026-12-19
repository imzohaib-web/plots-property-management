import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatPKR } from '../../utils/formatters';
import {
  formatExpenseDate,
  hasOptionalText,
} from '../../utils/expenseFormatters';

function SortableHeader({
  field,
  label,
  sortBy,
  sortOrder,
  onSort,
  align = 'left',
  className = '',
}) {
  const isActive = sortBy === field;
  const Icon = !isActive ? ChevronsUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = isActive
    ? sortOrder === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none';

  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`group inline-flex items-center gap-1 whitespace-nowrap transition hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
          align === 'right' ? 'flex-row-reverse' : ''
        } ${isActive ? 'text-[var(--pd-text-primary)]' : ''}`}
      >
        <span>{label}</span>
        <Icon
          className={`h-3 w-3 transition-opacity ${
            isActive
              ? 'text-[var(--pd-accent-primary)] opacity-100'
              : 'text-[var(--pd-text-muted)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function RowActionsMenu({ expense, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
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
    <div
      className="relative inline-block text-left"
      ref={menuRef}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${expense.title}`}
        className="rounded-[var(--pd-radius-md)] p-1.5 text-[var(--pd-text-muted)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`Actions for ${expense.title}`}
          className="absolute right-0 z-30 mt-1 w-32 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-1 shadow-[var(--pd-shadow-subtle)]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onEdit(expense);
            }}
            className="flex w-full items-center gap-2 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <Pencil className="h-3.5 w-3.5 text-[var(--pd-text-muted)]" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onDelete(expense);
            }}
            className="flex w-full items-center gap-2 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--pd-negative)] hover:bg-[var(--pd-negative-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export function ExpenseTable({
  expenses = [],
  sortBy,
  sortOrder,
  onSort,
  onView,
  onEdit,
  onDelete,
}) {
  const thBase =
    'sticky top-14 z-10 whitespace-nowrap bg-[var(--pd-bg-subtle)] py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--pd-text-muted)] border-b border-[var(--pd-border)]';

  return (
    <div className="hidden overflow-x-auto xl:overflow-x-visible lg:block">
      <table className="w-full min-w-[780px] xl:min-w-full border-collapse text-left text-xs">
        <thead>
          <tr>
            <SortableHeader
              field="date"
              label="Date"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className={`${thBase} pl-5 pr-3`}
            />
            <th scope="col" className={`${thBase} px-3`}>
              Title
            </th>
            <th scope="col" className={`${thBase} px-3`}>
              Category
            </th>
            <th scope="col" className={`${thBase} px-3`}>
              Paid to
            </th>
            <th scope="col" className={`${thBase} px-3`}>
              Method
            </th>
            <SortableHeader
              field="amount"
              label="Amount"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              align="right"
              className={`${thBase} px-3 text-right`}
            />
            <th scope="col" className={`${thBase} pl-2 pr-4 text-right`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--pd-border)]">
          {expenses.map((expense) => (
            <tr
              key={expense._id}
              tabIndex={0}
              onClick={() => onView(expense)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onView(expense);
                }
              }}
              className="cursor-pointer transition-colors duration-150 hover:bg-[var(--pd-bg-canvas)] focus-visible:bg-[var(--pd-bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pd-focus-ring)]"
            >
              <td className="whitespace-nowrap py-3 pl-5 pr-3 text-[var(--pd-text-secondary)] tabular-nums">
                {formatExpenseDate(expense.date)}
              </td>

              <td className="px-3 py-3">
                <p className="font-medium text-[var(--pd-text-primary)]">
                  {expense.title}
                </p>
                {hasOptionalText(expense.description) && (
                  <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-[var(--pd-text-muted)]">
                    {String(expense.description).trim()}
                  </p>
                )}
              </td>

              <td className="whitespace-nowrap px-3 py-3">
                <span className="inline-flex items-center rounded-[var(--pd-radius-sm)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--pd-text-secondary)]">
                  {expense.category}
                </span>
              </td>

              <td className="px-3 py-3">
                {hasOptionalText(expense.paidTo) ? (
                  <span className="text-[var(--pd-text-secondary)]">
                    {String(expense.paidTo).trim()}
                  </span>
                ) : (
                  <span className="text-[var(--pd-text-muted)]" title="Not specified">
                    —
                  </span>
                )}
              </td>

              <td className="whitespace-nowrap px-3 py-3">
                {hasOptionalText(expense.paymentMethod) ? (
                  <span className="text-[var(--pd-text-secondary)]">
                    {expense.paymentMethod}
                  </span>
                ) : (
                  <span className="text-[var(--pd-text-muted)]" title="Not specified">
                    —
                  </span>
                )}
              </td>

              <td className="whitespace-nowrap px-3 py-3 text-right">
                <span
                  className="text-sm font-semibold text-[var(--pd-text-primary)] tabular-nums"
                  title={formatPKR(expense.amount)}
                >
                  {formatPKR(expense.amount)}
                </span>
              </td>

              <td className="whitespace-nowrap py-3 pl-2 pr-4 text-right">
                <RowActionsMenu
                  expense={expense}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
