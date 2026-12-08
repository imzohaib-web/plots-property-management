const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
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

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Other'];

/**
 * Normalizes optional string fields so blank values become null.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
function normalizeOptionalString(value) {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
}

const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Expense category is required'],
      enum: {
        values: EXPENSE_CATEGORIES,
        message: '{VALUE} is not a supported expense category',
      },
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0, 'Expense amount cannot be negative'],
    },
    date: {
      type: Date,
      required: [true, 'Expense date is required'],
    },
    paymentMethod: {
      type: String,
      enum: {
        values: [...PAYMENT_METHODS, null],
        message: '{VALUE} is not a valid payment method',
      },
      default: null,
      set: normalizeOptionalString,
    },
    paidTo: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    receipt: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1 });
expenseSchema.index({ category: 1, date: -1 });

const Expense = mongoose.model('Expense', expenseSchema);
Expense.EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
Expense.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = Expense;
