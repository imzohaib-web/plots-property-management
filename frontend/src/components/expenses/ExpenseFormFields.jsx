import React from 'react';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../../constants/expenseOptions';
import { toExpenseDateInput } from '../../utils/expenseFormatters';

export const expenseLabelClass = 'mb-1.5 block text-[11px] font-medium text-slate-600';
export const expenseInputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

export function createEmptyExpenseForm() {
  return {
    title: '',
    category: '',
    amount: '',
    date: '',
    paymentMethod: '',
    paidTo: '',
    description: '',
    receipt: '',
    notes: '',
  };
}

/**
 * Converts an existing expense API record into a fully prepopulated form.
 *
 * @param {object|null|undefined} expense
 * @returns {object}
 */
export function expenseToForm(expense) {
  return {
    title: expense?.title || '',
    category: expense?.category || '',
    amount:
      expense?.amount !== null && expense?.amount !== undefined
        ? String(expense.amount)
        : '',
    date: toExpenseDateInput(expense?.date),
    paymentMethod: expense?.paymentMethod || '',
    paidTo: expense?.paidTo || '',
    description: expense?.description || '',
    receipt: expense?.receipt || '',
    notes: expense?.notes || '',
  };
}

/**
 * Client-side validation matching backend expense requirements.
 *
 * @param {object} form
 * @returns {Record<string, string>}
 */
export function validateExpenseForm(form) {
  const errors = {};
  const title = String(form?.title ?? '').trim();

  if (!title) {
    errors.title = 'Title is required.';
  }

  if (!form?.category) {
    errors.category = 'Category is required.';
  } else if (!EXPENSE_CATEGORIES.includes(form.category)) {
    errors.category = 'Select a valid category.';
  }

  const amountRaw = String(form?.amount ?? '').trim();
  if (!amountRaw) {
    errors.amount = 'Amount is required.';
  } else {
    const amount = Number(amountRaw);
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = 'Amount must be a positive number.';
    }
  }

  if (!form?.date) {
    errors.date = 'Date is required.';
  } else if (Number.isNaN(new Date(form.date).getTime())) {
    errors.date = 'Enter a valid date.';
  }

  if (form?.paymentMethod && !PAYMENT_METHODS.includes(form.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment method.';
  }

  return errors;
}

/**
 * Builds the POST/PUT payload from form state, trimming optional strings.
 *
 * @param {object} form
 * @returns {object}
 */
export function buildExpensePayload(form) {
  return {
    title: String(form.title ?? '').trim(),
    category: form.category,
    amount: Number(form.amount),
    date: form.date,
    paymentMethod: form.paymentMethod ? form.paymentMethod : null,
    paidTo: String(form.paidTo ?? '').trim(),
    description: String(form.description ?? '').trim(),
    receipt: String(form.receipt ?? '').trim(),
    notes: String(form.notes ?? '').trim(),
  };
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[11px] text-rose-600">
      {message}
    </p>
  );
}

function invalidClass(hasError) {
  return hasError ? 'border-rose-300 focus:ring-rose-500/20' : '';
}

function RequiredMark() {
  return (
    <span className="text-rose-600" aria-hidden="true">
      {' '}
      *
    </span>
  );
}

/**
 * Shared expense form fields used by the Add Expense and Edit Expense modals.
 * Field ids are prefixed so labels remain unique per modal instance.
 */
export function ExpenseFormFields({
  idPrefix = 'add',
  form,
  fieldErrors = {},
  onFieldChange,
  disabled = false,
  autofocus = true,
}) {
  const fieldId = (name) => `${idPrefix}-${name}`;
  const errorId = (name) => `${idPrefix}-${name}-error`;
  const describedBy = (name) => (fieldErrors[name] ? errorId(name) : undefined);

  const inputProps = (name) => ({
    id: fieldId(name),
    disabled,
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': describedBy(name),
    className: `${expenseInputClass} ${invalidClass(fieldErrors[name])}`,
  });

  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Expense Details
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={fieldId('title')} className={expenseLabelClass}>
              Title
              <RequiredMark />
            </label>
            <input
              {...inputProps('title')}
              data-autofocus={autofocus ? true : undefined}
              type="text"
              value={form.title}
              onChange={(event) => onFieldChange('title', event.target.value)}
              placeholder="e.g. December office rent"
              autoComplete="off"
            />
            <FieldError id={errorId('title')} message={fieldErrors.title} />
          </div>

          <div>
            <label htmlFor={fieldId('category')} className={expenseLabelClass}>
              Category
              <RequiredMark />
            </label>
            <select
              {...inputProps('category')}
              value={form.category}
              onChange={(event) => onFieldChange('category', event.target.value)}
            >
              <option value="">Select category</option>
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <FieldError id={errorId('category')} message={fieldErrors.category} />
          </div>

          <div>
            <label htmlFor={fieldId('amount')} className={expenseLabelClass}>
              Amount (PKR)
              <RequiredMark />
            </label>
            <input
              {...inputProps('amount')}
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => onFieldChange('amount', event.target.value)}
              placeholder="e.g. 85000"
            />
            <FieldError id={errorId('amount')} message={fieldErrors.amount} />
          </div>

          <div>
            <label htmlFor={fieldId('date')} className={expenseLabelClass}>
              Date
              <RequiredMark />
            </label>
            <input
              {...inputProps('date')}
              type="date"
              value={form.date}
              onChange={(event) => onFieldChange('date', event.target.value)}
            />
            <FieldError id={errorId('date')} message={fieldErrors.date} />
          </div>

          <div>
            <label htmlFor={fieldId('payment-method')} className={expenseLabelClass}>
              Payment Method
            </label>
            <select
              id={fieldId('payment-method')}
              disabled={disabled}
              value={form.paymentMethod}
              onChange={(event) => onFieldChange('paymentMethod', event.target.value)}
              aria-invalid={Boolean(fieldErrors.paymentMethod)}
              aria-describedby={describedBy('paymentMethod')}
              className={`${expenseInputClass} ${invalidClass(fieldErrors.paymentMethod)}`}
            >
              <option value="">Not specified</option>
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
            <FieldError
              id={errorId('paymentMethod')}
              message={fieldErrors.paymentMethod}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={fieldId('paid-to')} className={expenseLabelClass}>
              Paid To
            </label>
            <input
              {...inputProps('paidTo')}
              id={fieldId('paid-to')}
              type="text"
              value={form.paidTo}
              onChange={(event) => onFieldChange('paidTo', event.target.value)}
              placeholder="e.g. Landlord or utility provider"
              autoComplete="off"
            />
            <FieldError id={errorId('paidTo')} message={fieldErrors.paidTo} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={fieldId('description')} className={expenseLabelClass}>
              Description
            </label>
            <textarea
              {...inputProps('description')}
              rows={3}
              value={form.description}
              onChange={(event) => onFieldChange('description', event.target.value)}
              placeholder="Optional details about this expense"
              className={`${expenseInputClass} resize-y ${invalidClass(
                fieldErrors.description
              )}`}
            />
            <FieldError
              id={errorId('description')}
              message={fieldErrors.description}
            />
          </div>

          <div>
            <label htmlFor={fieldId('receipt')} className={expenseLabelClass}>
              Receipt / Reference Number
            </label>
            <input
              {...inputProps('receipt')}
              type="text"
              value={form.receipt}
              onChange={(event) => onFieldChange('receipt', event.target.value)}
              placeholder="e.g. INV-2026-001"
              autoComplete="off"
            />
            <FieldError id={errorId('receipt')} message={fieldErrors.receipt} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={fieldId('notes')} className={expenseLabelClass}>
              Notes
            </label>
            <textarea
              {...inputProps('notes')}
              rows={3}
              value={form.notes}
              onChange={(event) => onFieldChange('notes', event.target.value)}
              placeholder="Optional internal notes"
              className={`${expenseInputClass} resize-y ${invalidClass(
                fieldErrors.notes
              )}`}
            />
            <FieldError id={errorId('notes')} message={fieldErrors.notes} />
          </div>
        </div>
      </section>
    </div>
  );
}
