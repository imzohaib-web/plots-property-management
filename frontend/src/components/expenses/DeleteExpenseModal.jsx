import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { expenseService } from '../../services/expenseService';
import { formatPKR } from '../../utils/formatters';
import { formatOptionalText } from '../../utils/expenseFormatters';

/**
 * Confirmation dialog for permanent expense deletion with duplicate-submit
 * guarding and inline error feedback.
 */
export function DeleteExpenseModal({ open, expense, onClose, onDeleted }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setSubmitting(false);
    setError(null);
    submittingRef.current = false;
  }, [open, expense?._id]);

  const handleRequestClose = () => {
    if (submittingRef.current) return;
    onClose();
  };

  const handleConfirm = async () => {
    if (submittingRef.current || !expense?._id) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      await expenseService.deleteExpense(expense._id);
      onDeleted(expense);
    } catch (err) {
      setError(err?.message || 'Could not delete expense.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const title = formatOptionalText(expense?.title);

  return (
    <Modal
      open={open}
      onClose={handleRequestClose}
      title="Delete Expense"
      description="This action is permanent."
      size="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={handleRequestClose}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {submitting ? 'Deleting...' : 'Delete Expense'}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-3 text-xs text-rose-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
        <div>
          <p className="font-medium text-rose-900">
            Permanently delete &ldquo;{title}&rdquo;?
          </p>
          <p className="mt-1">
            This expense record ({formatPKR(expense?.amount)}) will be removed
            permanently. This action cannot be undone.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-xs text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            <span className="font-medium">Could not delete expense:</span> {error}
          </span>
        </div>
      )}
    </Modal>
  );
}
