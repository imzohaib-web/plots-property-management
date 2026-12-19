import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { expenseService } from '../../services/expenseService';
import {
  ExpenseFormFields,
  buildExpensePayload,
  createEmptyExpenseForm,
  expenseToForm,
  validateExpenseForm,
} from './ExpenseFormFields';

/**
 * Reusable Add / Edit expense modal. Handles client validation, backend
 * validation details, duplicate-submit protection, and save callbacks.
 */
export function ExpenseFormModal({
  open,
  mode = 'create',
  expense = null,
  onClose,
  onSaved,
}) {
  const isEdit = mode === 'edit';
  const formId = `${isEdit ? 'edit' : 'add'}-expense-form`;

  const [form, setForm] = useState(createEmptyExpenseForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setForm(isEdit && expense ? expenseToForm(expense) : createEmptyExpenseForm());
    setFieldErrors({});
    setSubmitError(null);
    setSubmitting(false);
    submittingRef.current = false;
  }, [open, isEdit, expense]);

  const handleRequestClose = () => {
    if (submittingRef.current) return;
    onClose();
  };

  const handleFieldChange = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const errors = validateExpenseForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please fix the highlighted fields before saving.');
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const payload = buildExpensePayload(form);
      const saved =
        isEdit && expense?._id
          ? await expenseService.updateExpense(expense._id, payload)
          : await expenseService.createExpense(payload);
      onSaved(saved, mode);
    } catch (err) {
      const details = Array.isArray(err?.details) ? err.details : [];
      const mappedErrors = {};
      details.forEach((detail) => {
        if (detail?.field) {
          mappedErrors[detail.field] = detail.message || 'Invalid value.';
        }
      });
      if (Object.keys(mappedErrors).length > 0) {
        setFieldErrors(mappedErrors);
      }
      setSubmitError(
        err?.message ||
          (isEdit ? 'Could not update expense.' : 'Could not add expense.')
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const footer = (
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
        type="submit"
        form={formId}
        disabled={submitting}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        {submitting
          ? isEdit
            ? 'Saving...'
            : 'Adding...'
          : isEdit
            ? 'Save Changes'
            : 'Add Expense'}
      </button>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={handleRequestClose}
      title={isEdit ? 'Edit Expense' : 'Add Expense'}
      description={
        isEdit
          ? 'Update the recorded expense details. Required fields are marked with *.'
          : 'Record a new office operating expense. Required fields are marked with *.'
      }
      size="max-w-3xl"
      footer={footer}
    >
      {submitError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <form id={formId} onSubmit={handleSubmit} noValidate>
        <ExpenseFormFields
          idPrefix={isEdit ? 'edit' : 'add'}
          form={form}
          fieldErrors={fieldErrors}
          onFieldChange={handleFieldChange}
          disabled={submitting}
        />
      </form>
    </Modal>
  );
}
