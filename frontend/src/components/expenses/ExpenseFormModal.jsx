import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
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
 * Reusable Add / Edit expense modal. Supports "Save" and "Save & add another",
 * dirty-form discard guard, and inline validation.
 */
export function ExpenseFormModal({
  open,
  mode = 'create',
  expense = null,
  initialCategory = '',
  onClose,
  onSaved,
}) {
  const isEdit = mode === 'edit';
  const formId = `${isEdit ? 'edit' : 'add'}-expense-form`;

  const [form, setForm] = useState(createEmptyExpenseForm);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorTrigger, setErrorTrigger] = useState(0);
  const submittingRef = useRef(false);
  const saveAndAnotherRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    let initial;
    if (isEdit && expense) {
      initial = expenseToForm(expense);
    } else {
      initial = createEmptyExpenseForm({ category: initialCategory });
    }
    setForm(initial);
    setInitialSnapshot(JSON.stringify(initial));
    setFieldErrors({});
    setSubmitError(null);
    setToastMessage(null);
    setSubmitting(false);
    setErrorTrigger(0);
    submittingRef.current = false;
    saveAndAnotherRef.current = false;
  }, [open, isEdit, expense, initialCategory]);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const isDirty = useMemo(
    () => open && initialSnapshot !== '' && JSON.stringify(form) !== initialSnapshot,
    [open, form, initialSnapshot]
  );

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

  const handleFieldBlur = (name) => {
    const errors = validateExpenseForm(form);
    if (errors[name]) {
      setFieldErrors((current) => ({ ...current, [name]: errors[name] }));
    }
  };

  const submitForm = async (addAnother = false) => {
    if (submittingRef.current) return;

    const errors = validateExpenseForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please fix the highlighted fields before saving.');
      setErrorTrigger((n) => n + 1);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    submittingRef.current = true;
    saveAndAnotherRef.current = addAnother;
    setSubmitting(true);

    try {
      const payload = buildExpensePayload(form);
      const saved =
        isEdit && expense?._id
          ? await expenseService.updateExpense(expense._id, payload)
          : await expenseService.createExpense(payload);

      if (addAnother && !isEdit) {
        const nextForm = createEmptyExpenseForm({
          date: form.date,
          category: form.category,
        });
        setForm(nextForm);
        setInitialSnapshot(JSON.stringify(nextForm));
        setToastMessage(`Saved "${saved?.title || payload.title}". Ready for another.`);
        onSaved(saved, mode, { keepOpen: true });
      } else {
        onSaved(saved, mode, { keepOpen: false });
      }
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
        setErrorTrigger((n) => n + 1);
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

  const handleSubmit = (event) => {
    event.preventDefault();
    submitForm(false);
  };

  const footer = (requestClose) => (
    <>
      <button
        type="button"
        onClick={requestClose}
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancel
      </button>
      {!isEdit && (
        <button
          type="button"
          onClick={() => submitForm(true)}
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-accent-primary)] bg-[var(--pd-bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--pd-accent-primary)] transition hover:bg-[var(--pd-accent-primary-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Save &amp; add another
        </button>
      )}
      <button
        type="submit"
        form={formId}
        disabled={submitting}
        className="inline-flex items-center justify-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting && (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        )}
        {submitting
          ? isEdit
            ? 'Saving...'
            : 'Adding...'
          : isEdit
            ? 'Save changes'
            : 'Save'}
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
          ? 'Update the recorded expense details.'
          : 'Record a new office operating expense.'
      }
      size="max-w-[640px]"
      isDirty={isDirty}
      errorTrigger={errorTrigger}
      footer={footer}
    >
      {toastMessage && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border-strong)] bg-[var(--pd-accent-primary-tint)] px-3 py-2 text-xs font-medium text-[var(--pd-accent-primary)]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[var(--pd-radius-lg)] border border-[var(--pd-negative-border)] bg-[var(--pd-negative-bg)] px-3 py-2.5 text-xs text-[var(--pd-negative)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <form id={formId} onSubmit={handleSubmit} noValidate>
        <ExpenseFormFields
          idPrefix={isEdit ? 'edit' : 'add'}
          form={form}
          fieldErrors={fieldErrors}
          onFieldChange={handleFieldChange}
          onFieldBlur={handleFieldBlur}
          disabled={submitting}
        />
      </form>
    </Modal>
  );
}
