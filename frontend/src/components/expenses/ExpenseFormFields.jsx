import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../../constants/expenseOptions';
import { toExpenseDateInput } from '../../utils/expenseFormatters';
import {
  DatePickerField,
  MoneyInput,
  StyledCombobox,
  fieldInputClass,
  fieldLabelClass,
  getTodayISO,
  invalidFieldClass,
} from '../common/FormControls';

const TOP_EXPENSE_CATEGORIES = [
  'Office Rent',
  'Electricity',
  'Staff Salaries',
  'Maintenance',
  'Stationery',
  'Internet',
];

export function createEmptyExpenseForm(overrides = {}) {
  return {
    title: '',
    category: overrides.category || '',
    amount: '',
    date: overrides.date || getTodayISO(),
    paymentMethod: '',
    paidTo: '',
    description: '',
    receipt: '',
    notes: '',
  };
}

/**
 * Converts an existing expense API record into a fully prepopulated form.
 */
export function expenseToForm(expense) {
  const desc = String(expense?.description ?? '').trim();
  const note = String(expense?.notes ?? '').trim();
  const mergedNotes =
    desc && note && desc !== note ? `${desc}\n\n${note}` : note || desc;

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
    description: desc,
    receipt: expense?.receipt || '',
    notes: mergedNotes,
  };
}

/**
 * Client-side validation matching backend expense requirements.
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
 * Builds the POST/PUT payload from form state, mapping merged UI notes to
 * both `notes` and `description` when needed.
 */
export function buildExpensePayload(form) {
  const trimmedNotes = String(form.notes ?? '').trim();
  return {
    title: String(form.title ?? '').trim(),
    category: form.category,
    amount: Number(form.amount),
    date: form.date,
    paymentMethod: form.paymentMethod ? form.paymentMethod : null,
    paidTo: String(form.paidTo ?? '').trim(),
    description: trimmedNotes,
    receipt: String(form.receipt ?? '').trim(),
    notes: trimmedNotes,
  };
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[11px] font-medium text-[var(--pd-negative)]">
      {message}
    </p>
  );
}

function RequiredMark() {
  return (
    <span className="text-[var(--pd-negative)]" aria-hidden="true">
      {' '}
      *
    </span>
  );
}

/**
 * Shared expense form fields used by Add Expense and Edit Expense modals.
 */
export function ExpenseFormFields({
  idPrefix = 'add',
  form,
  fieldErrors = {},
  onFieldChange,
  onFieldBlur,
  disabled = false,
  autofocus = true,
}) {
  const [moreOpen, setMoreOpen] = useState(
    Boolean(form.paidTo?.trim() || form.receipt?.trim() || form.notes?.trim())
  );

  const fieldId = (name) => `${idPrefix}-${name}`;
  const errorId = (name) => `${idPrefix}-${name}-error`;
  const describedBy = (name) => (fieldErrors[name] ? errorId(name) : undefined);

  const moreCategoryOptions = useMemo(
    () =>
      EXPENSE_CATEGORIES.filter((c) => !TOP_EXPENSE_CATEGORIES.includes(c)).map(
        (c) => ({ value: c, label: c })
      ),
    []
  );

  const isMoreCategorySelected =
    Boolean(form.category) && !TOP_EXPENSE_CATEGORIES.includes(form.category);

  return (
    <div className="space-y-5">
      {/* 1. Hero Amount */}
      <div>
        <label htmlFor={fieldId('amount')} className={fieldLabelClass}>
          Amount (PKR)
          <RequiredMark />
        </label>
        <MoneyInput
          id={fieldId('amount')}
          variant="hero"
          allowDecimal
          autofocus={autofocus}
          disabled={disabled}
          value={form.amount}
          onChange={(val) => onFieldChange('amount', val)}
          onBlur={() => onFieldBlur?.('amount')}
          placeholder="0"
          hasError={Boolean(fieldErrors.amount)}
          ariaDescribedBy={describedBy('amount')}
        />
        <FieldError id={errorId('amount')} message={fieldErrors.amount} />
      </div>

      {/* 2. Title */}
      <div>
        <label htmlFor={fieldId('title')} className={fieldLabelClass}>
          Title
          <RequiredMark />
        </label>
        <input
          id={fieldId('title')}
          type="text"
          disabled={disabled}
          value={form.title}
          onChange={(event) => onFieldChange('title', event.target.value)}
          onBlur={() => onFieldBlur?.('title')}
          placeholder="e.g. December office rent"
          autoComplete="off"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy('title')}
          className={`${fieldInputClass} ${
            fieldErrors.title ? invalidFieldClass : ''
          }`}
        />
        <FieldError id={errorId('title')} message={fieldErrors.title} />
      </div>

      {/* 3. Category Chips + "More" Combobox */}
      <div>
        <label htmlFor={fieldId('category-more')} className={fieldLabelClass}>
          Category
          <RequiredMark />
        </label>
        <div
          role="group"
          aria-label="Expense categories"
          className="flex flex-wrap items-center gap-1.5"
        >
          {TOP_EXPENSE_CATEGORIES.map((category) => {
            const active = form.category === category;
            return (
              <button
                key={category}
                type="button"
                disabled={disabled}
                onClick={() => onFieldChange('category', category)}
                aria-pressed={active}
                className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  active
                    ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
                    : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
                }`}
              >
                {category}
              </button>
            );
          })}

          <div className="w-40">
            <StyledCombobox
              id={fieldId('category-more')}
              value={isMoreCategorySelected ? form.category : ''}
              onChange={(val) => onFieldChange('category', val)}
              options={moreCategoryOptions}
              placeholder="More categories..."
              disabled={disabled}
              hasError={Boolean(fieldErrors.category)}
              ariaDescribedBy={describedBy('category')}
            />
          </div>
        </div>
        <FieldError id={errorId('category')} message={fieldErrors.category} />
      </div>

      {/* 4. Date + Payment Method Segmented Control */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label htmlFor={fieldId('date')} className={fieldLabelClass}>
            Date
            <RequiredMark />
          </label>
          <DatePickerField
            id={fieldId('date')}
            value={form.date}
            onChange={(val) => onFieldChange('date', val)}
            disabled={disabled}
            clearable={false}
            hasError={Boolean(fieldErrors.date)}
            ariaDescribedBy={describedBy('date')}
          />
          <FieldError id={errorId('date')} message={fieldErrors.date} />
        </div>

        <div className="sm:col-span-7">
          <span className={fieldLabelClass}>Payment method</span>
          <div
            role="group"
            aria-label="Payment method"
            className="inline-flex w-full flex-wrap items-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] p-0.5"
          >
            {PAYMENT_METHODS.map((method) => {
              const active = form.paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onFieldChange('paymentMethod', active ? '' : method)
                  }
                  aria-pressed={active}
                  className={`flex-1 rounded-[var(--pd-radius-md)] px-2 py-1.5 text-center text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    active
                      ? 'bg-[var(--pd-bg-surface)] text-[var(--pd-accent-primary)] shadow-[var(--pd-shadow-subtle)]'
                      : 'text-[var(--pd-text-secondary)] hover:text-[var(--pd-text-primary)]'
                  }`}
                >
                  {method}
                </button>
              );
            })}
          </div>
          <FieldError
            id={errorId('paymentMethod')}
            message={fieldErrors.paymentMethod}
          />
        </div>
      </div>

      {/* 5. Collapsed More Details */}
      <section className="border-t border-[var(--pd-border)] pt-4">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-sm)] text-xs font-medium text-[var(--pd-text-secondary)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
        >
          {moreOpen ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>More details</span>
        </button>

        {moreOpen && (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={fieldId('paid-to')} className={fieldLabelClass}>
                Paid to
              </label>
              <input
                id={fieldId('paid-to')}
                type="text"
                disabled={disabled}
                value={form.paidTo}
                onChange={(event) => onFieldChange('paidTo', event.target.value)}
                placeholder="e.g. Landlord or utility provider"
                autoComplete="off"
                className={fieldInputClass}
              />
            </div>

            <div>
              <label htmlFor={fieldId('receipt')} className={fieldLabelClass}>
                Receipt / Reference number
              </label>
              <input
                id={fieldId('receipt')}
                type="text"
                disabled={disabled}
                value={form.receipt}
                onChange={(event) => onFieldChange('receipt', event.target.value)}
                placeholder="e.g. INV-2026-001"
                autoComplete="off"
                className={`${fieldInputClass} tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={fieldId('notes')} className={fieldLabelClass}>
                Notes
              </label>
              <textarea
                id={fieldId('notes')}
                rows={2}
                disabled={disabled}
                value={form.notes}
                onChange={(event) => onFieldChange('notes', event.target.value)}
                placeholder="Optional description or internal notes"
                className={`${fieldInputClass} resize-y`}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
