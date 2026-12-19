import React from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { formatPKR } from '../../utils/formatters';
import {
  formatExpenseDate,
  hasOptionalText,
} from '../../utils/expenseFormatters';

function CardField({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-xs font-medium text-slate-700">
        {children}
      </dd>
    </div>
  );
}

function OptionalValue({ value }) {
  if (!hasOptionalText(value)) {
    return <span className="font-normal italic text-slate-400">Not specified</span>;
  }
  return <span title={String(value)}>{String(value).trim()}</span>;
}

export function ExpenseCards({ expenses = [], onView, onEdit, onDelete }) {
  return (
    <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 lg:hidden">
      {expenses.map((expense) => (
        <article
          key={expense._id}
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                {formatExpenseDate(expense.date)}
              </p>
              <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                <button
                  type="button"
                  onClick={() => onView(expense)}
                  className="rounded text-left transition hover:text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  title={`View details for ${expense.title}`}
                >
                  {expense.title}
                </button>
              </h3>
            </div>
            <p className="shrink-0 font-semibold text-slate-900 tabular-nums">
              {formatPKR(expense.amount)}
            </p>
          </div>

          <div className="mt-2">
            <span className="inline-flex max-w-full items-center truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {expense.category}
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <CardField label="Paid To">
              <OptionalValue value={expense.paidTo} />
            </CardField>
            <CardField label="Payment Method">
              <OptionalValue value={expense.paymentMethod} />
            </CardField>
          </dl>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onView(expense)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
              aria-label={`View details for ${expense.title}`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              View details
            </button>
            <button
              type="button"
              onClick={() => onEdit(expense)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
              aria-label={`Edit ${expense.title}`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(expense)}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1"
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
