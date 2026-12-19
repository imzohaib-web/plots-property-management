/**
 * Expense option sets mirrored from the backend Expense schema.
 * Keep these in sync with backend/models/Expense.js.
 */
export const EXPENSE_CATEGORIES = [
  'Office Rent',
  'Electricity',
  'Gas',
  'Internet',
  'Water',
  'Refreshments',
  'Staff Salaries',
  'Salaries',
  'Transportation',
  'Maintenance',
  'Stationery',
  'Miscellaneous',
];

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Other'];

/**
 * Backend query token used to filter expenses whose payment method is unset.
 */
export const UNSPECIFIED_PAYMENT_TOKEN = 'unspecified';

export const EXPENSE_SORTABLE_FIELDS = new Set(['date', 'amount']);
export const DEFAULT_EXPENSE_SORT_BY = 'date';
export const DEFAULT_EXPENSE_SORT_ORDER = 'desc';
export const EXPENSE_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
export const DEFAULT_EXPENSE_PAGE_SIZE = 10;

export const EXPENSE_FILTER_KEYS = [
  'category',
  'paymentMethod',
  'minAmount',
  'maxAmount',
  'startDate',
  'endDate',
];
