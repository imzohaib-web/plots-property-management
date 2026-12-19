import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import { formatPKR } from '../../utils/formatters';
import {
  formatExpenseDate,
  hasOptionalText,
} from '../../utils/expenseFormatters';

function SortableHeader({ field, label, sortBy, sortOrder, onSort, className = '' }) {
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
        className={`inline-flex items-center gap-1 whitespace-nowrap transition hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
          isActive ? 'text-slate-800' : ''
        }`}
      >
        {label}
        <Icon
          className={`h-3 w-3 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function MutedValue({ children }) {
  return <span className="italic text-slate-400">{children}</span>;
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
  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full min-w-[920px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <SortableHeader
              field="date"
              label="Date"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap py-2.5 pl-5 pr-3"
            />
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Title
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Category
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Paid To
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Payment Method
            </th>
            <SortableHeader
              field="amount"
              label="Amount"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap px-3 py-2.5 text-right"
            />
            <th scope="col" className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {expenses.map((expense) => (
            <tr key={expense._id} className="transition-colors hover:bg-slate-50/70">
              <td className="whitespace-nowrap py-2.5 pl-5 pr-3 text-slate-600 tabular-nums">
                {formatExpenseDate(expense.date)}
              </td>
              <td className="px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => onView(expense)}
                  className="block max-w-[200px] truncate rounded text-left font-medium text-slate-900 transition hover:text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  title={`View details for ${expense.title}`}
                >
                  {expense.title}
                </button>
              </td>
              <td className="px-3 py-2.5">
                <span
                  className="inline-flex max-w-[130px] items-center truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                  title={expense.category}
                >
                  {expense.category}
                </span>
              </td>
              <td className="px-3 py-2.5">
                {hasOptionalText(expense.paidTo) ? (
                  <span
                    className="block max-w-[140px] truncate text-slate-600"
                    title={String(expense.paidTo)}
                  >
                    {String(expense.paidTo).trim()}
                  </span>
                ) : (
                  <MutedValue>Not specified</MutedValue>
                )}
              </td>
              <td className="px-3 py-2.5">
                {hasOptionalText(expense.paymentMethod) ? (
                  <span className="whitespace-nowrap text-slate-600">
                    {expense.paymentMethod}
                  </span>
                ) : (
                  <MutedValue>Not specified</MutedValue>
                )}
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 text-right">
                <span
                  className="font-semibold text-slate-900 tabular-nums"
                  title={formatPKR(expense.amount)}
                >
                  {formatPKR(expense.amount)}
                </span>
              </td>
              <td className="whitespace-nowrap py-2.5 pl-3 pr-5">
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onView(expense)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                    aria-label={`View details for ${expense.title}`}
                    title="View details"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(expense)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                    aria-label={`Edit ${expense.title}`}
                    title="Edit expense"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(expense)}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-1 text-[11px] font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1"
                    aria-label={`Delete ${expense.title}`}
                    title="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
