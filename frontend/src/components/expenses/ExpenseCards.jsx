import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { formatPKR } from '../../utils/formatters';
import {
  formatExpenseDate,
  hasOptionalText,
} from '../../utils/expenseFormatters';

function CardField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-[var(--pd-text-muted)]">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-xs font-medium text-[var(--pd-text-secondary)]">
        {children}
      </dd>
    </div>
  );
}

function OptionalValue({ value }) {
  if (!hasOptionalText(value)) {
    return (
      <span className="font-normal text-[var(--pd-text-muted)]" title="Not specified">
        —
      </span>
    );
  }
  return <span title={String(value)}>{String(value).trim()}</span>;
}

export function ExpenseCards({ expenses = [], onView, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:hidden">
      {expenses.map((expense) => (
        <article
          key={expense._id}
          onClick={() => onView(expense)}
          className="min-w-0 cursor-pointer rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-4 transition hover:border-[var(--pd-border-strong)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--pd-text-muted)] tabular-nums">
                {formatExpenseDate(expense.date)}
              </p>
              <h3 className="mt-0.5 truncate text-sm font-semibold text-[var(--pd-text-primary)]">
                {expense.title}
              </h3>
              {hasOptionalText(expense.description) && (
                <p className="mt-0.5 truncate text-[11px] text-[var(--pd-text-muted)]">
                  {String(expense.description).trim()}
                </p>
              )}
            </div>
            <p className="shrink-0 text-sm font-semibold text-[var(--pd-text-primary)] tabular-nums">
              {formatPKR(expense.amount)}
            </p>
          </div>

          <div className="mt-2.5">
            <span className="inline-flex max-w-full items-center truncate rounded-[var(--pd-radius-sm)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--pd-text-secondary)]">
              {expense.category}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <CardField label="Paid to">
              <OptionalValue value={expense.paidTo} />
            </CardField>
            <CardField label="Method">
              <OptionalValue value={expense.paymentMethod} />
            </CardField>
          </dl>

          <div
            className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--pd-border)] pt-3"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onEdit(expense)}
              className="inline-flex items-center gap-1 rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              aria-label={`Edit ${expense.title}`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(expense)}
              className="inline-flex items-center gap-1 rounded-[var(--pd-radius-md)] border border-[var(--pd-negative-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--pd-negative)] transition hover:bg-[var(--pd-negative-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              aria-label={`Delete ${expense.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
