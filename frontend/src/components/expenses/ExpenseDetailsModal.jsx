import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from '../common/Modal';
import { SectionError } from '../common/SectionError';
import { expenseService } from '../../services/expenseService';
import { formatPKR } from '../../utils/formatters';
import {
  formatExpenseDate,
  formatExpenseTimestamp,
  hasOptionalText,
} from '../../utils/expenseFormatters';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

function DetailItem({ label, children, className = '', preserveWhitespace = false }) {
  const value =
    typeof children === 'string' && preserveWhitespace
      ? children
      : children;

  return (
    <div className={className}>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd
        className={`mt-1 text-sm text-slate-700 ${
          preserveWhitespace ? 'whitespace-pre-wrap break-words' : 'break-words'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function OptionalText({ value, preserveWhitespace = false }) {
  if (!hasOptionalText(value)) {
    return <span className="italic text-slate-400">Not specified</span>;
  }
  return (
    <span className={preserveWhitespace ? 'whitespace-pre-wrap break-words' : 'break-words'}>
      {String(value).trim()}
    </span>
  );
}

function DetailsSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-1.5">
            <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="space-y-1.5 border-t border-slate-100 pt-4">
        <div className="h-2.5 w-24 animate-pulse rounded bg-slate-100" />
        <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
      </div>
      <span className="sr-only" role="status">
        Loading expense details…
      </span>
    </div>
  );
}

/**
 * Fetches the selected expense via GET /api/expenses/:id and displays every
 * stored field with "Not specified" fallbacks for empty optional values.
 */
export function ExpenseDetailsModal({ open, expenseId, onClose }) {
  const [expense, setExpense] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const loadExpense = useCallback(async () => {
    if (!expenseId) return;
    if (abortRef.current) abortRef.current.abort();

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    try {
      const result = await expenseService.getExpense(expenseId, controller.signal);
      if (controller.signal.aborted) return;
      setExpense(result);
    } catch (err) {
      if (isCanceled(err) || controller.signal.aborted) return;
      setError(err?.message || 'Could not load expense details.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [expenseId]);

  useEffect(() => {
    if (!open) {
      if (abortRef.current) abortRef.current.abort();
      return undefined;
    }

    setExpense(null);
    loadExpense();

    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [open, loadExpense]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Expense Details"
      description={
        expense
          ? `${formatExpenseDate(expense.date)} · ${formatPKR(expense.amount)}`
          : 'Full details of the selected expense record.'
      }
      size="max-w-2xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
        >
          Close
        </button>
      }
    >
      {loading ? (
        <DetailsSkeleton />
      ) : error ? (
        <SectionError
          title="Could not load expense details"
          message={error}
          onRetry={loadExpense}
        />
      ) : expense ? (
        <div className="space-y-5">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <DetailItem label="Title" className="sm:col-span-2">
              <span className="font-medium text-slate-900">{expense.title}</span>
            </DetailItem>

            <DetailItem label="Category">
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {expense.category}
              </span>
            </DetailItem>

            <DetailItem label="Amount (PKR)">
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatPKR(expense.amount)}
              </span>
            </DetailItem>

            <DetailItem label="Date">{formatExpenseDate(expense.date)}</DetailItem>

            <DetailItem label="Payment Method">
              <OptionalText value={expense.paymentMethod} />
            </DetailItem>

            <DetailItem label="Paid To" className="sm:col-span-2">
              <OptionalText value={expense.paidTo} />
            </DetailItem>

            <DetailItem
              label="Description"
              className="sm:col-span-2"
              preserveWhitespace
            >
              <OptionalText value={expense.description} preserveWhitespace />
            </DetailItem>

            <DetailItem label="Receipt / Reference Number">
              <OptionalText value={expense.receipt} />
            </DetailItem>

            <DetailItem
              label="Notes"
              className="sm:col-span-2"
              preserveWhitespace
            >
              <OptionalText value={expense.notes} preserveWhitespace />
            </DetailItem>
          </dl>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <DetailItem label="Created At">
              {formatExpenseTimestamp(expense.createdAt)}
            </DetailItem>
            <DetailItem label="Updated At">
              {formatExpenseTimestamp(expense.updatedAt)}
            </DetailItem>
            {expense._id && (
              <DetailItem label="Expense ID" className="sm:col-span-2">
                <span className="break-all font-mono text-[11px] text-slate-500">
                  {expense._id}
                </span>
              </DetailItem>
            )}
          </dl>
        </div>
      ) : null}
    </Modal>
  );
}
