const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { ApiError } = require('../middleware/errorMiddleware');

const ALLOWED_SORT_FIELDS = new Set(['date', 'amount', 'createdAt', 'updatedAt']);
const UNSPECIFIED_TOKENS = new Set(['unspecified', 'null', 'none']);
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isUnspecifiedToken(value) {
  if (value === null) return true;
  if (typeof value !== 'string') return false;
  return UNSPECIFIED_TOKENS.has(value.trim().toLowerCase());
}

function assertValidObjectId(id, label = 'expense ID') {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

function parsePositiveAmount(value, fieldName = 'amount') {
  if (value === undefined || value === null || value === '') {
    throw new ApiError(400, `${fieldName} is required`);
  }
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new ApiError(400, `${fieldName} must be a positive number`);
  }
  return num;
}

function parseQueryNonNegativeNumber(value, fieldName) {
  if (value === undefined || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new ApiError(400, `${fieldName} must be a valid non-negative number`);
  }
  return num;
}

function parseRequiredDate(value, fieldName = 'date') {
  if (value === undefined || value === null || value === '') {
    throw new ApiError(400, `${fieldName} is required`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  return parsed;
}

function parseFilterDate(value, fieldName, isEndOfRange = false) {
  if (value === undefined || value === '') return undefined;
  const raw = String(value).trim();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  if (isEndOfRange && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
}

function validateCategory(rawCategory) {
  if (typeof rawCategory !== 'string' || !rawCategory.trim()) {
    throw new ApiError(400, 'category is required');
  }
  const trimmed = rawCategory.trim();
  if (!Expense.EXPENSE_CATEGORIES.includes(trimmed)) {
    throw new ApiError(
      400,
      `Invalid category "${trimmed}". Allowed values: ${Expense.EXPENSE_CATEGORIES.join(', ')}`
    );
  }
  return trimmed;
}

function validatePaymentMethod(rawMethod) {
  if (rawMethod === undefined) return undefined;
  if (rawMethod === null || rawMethod === '') return null;

  const trimmed = String(rawMethod).trim();
  if (!Expense.PAYMENT_METHODS.includes(trimmed)) {
    throw new ApiError(
      400,
      `Invalid paymentMethod "${trimmed}". Allowed values: ${Expense.PAYMENT_METHODS.join(', ')}`
    );
  }
  return trimmed;
}

function parsePagination(query, defaultLimit = 10) {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : defaultLimit;

  if (!Number.isInteger(rawPage) || rawPage < 1) {
    throw new ApiError(400, 'page must be a positive integer');
  }
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) {
    throw new ApiError(400, 'limit must be an integer between 1 and 100');
  }

  return { page: rawPage, limit: rawLimit, skip: (rawPage - 1) * rawLimit };
}

function parseSort(query) {
  const sortBy = query.sortBy ? String(query.sortBy).trim() : 'date';
  const sortOrderRaw = query.sortOrder ? String(query.sortOrder).trim().toLowerCase() : 'desc';

  if (!ALLOWED_SORT_FIELDS.has(sortBy)) {
    throw new ApiError(
      400,
      `Invalid sortBy field. Allowed fields: ${Array.from(ALLOWED_SORT_FIELDS).join(', ')}`
    );
  }
  if (sortOrderRaw !== 'asc' && sortOrderRaw !== 'desc') {
    throw new ApiError(400, 'sortOrder must be either "asc" or "desc"');
  }

  return { [sortBy]: sortOrderRaw === 'asc' ? 1 : -1, _id: -1 };
}

function buildDateRangeFilter(query) {
  const startDate = parseFilterDate(query.startDate, 'startDate', false);
  const endDate = parseFilterDate(query.endDate, 'endDate', true);

  if (startDate && endDate && startDate > endDate) {
    throw new ApiError(400, 'startDate cannot be after endDate');
  }

  if (!startDate && !endDate) {
    return undefined;
  }

  const range = {};
  if (startDate) range.$gte = startDate;
  if (endDate) range.$lte = endDate;
  return range;
}

function buildExpenseFilter(query) {
  const filter = {};

  const searchTerm = typeof query.search === 'string' ? query.search.trim() : '';
  if (searchTerm) {
    const regex = { $regex: escapeRegex(searchTerm), $options: 'i' };
    filter.$or = [
      { description: regex },
      { receipt: regex },
      { title: regex },
      { paidTo: regex },
      { notes: regex },
    ];
  }

  if (query.category !== undefined && query.category !== '') {
    const categories = String(query.category)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map(validateCategory);

    if (categories.length === 1) {
      filter.category = categories[0];
    } else if (categories.length > 1) {
      filter.category = { $in: categories };
    }
  }

  if (query.paymentMethod !== undefined && query.paymentMethod !== '') {
    if (isUnspecifiedToken(query.paymentMethod)) {
      filter.paymentMethod = null;
    } else {
      const methods = String(query.paymentMethod)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .map(validatePaymentMethod);

      if (methods.length === 1) {
        filter.paymentMethod = methods[0];
      } else if (methods.length > 1) {
        filter.paymentMethod = { $in: methods };
      }
    }
  }

  const minAmount = parseQueryNonNegativeNumber(query.minAmount, 'minAmount');
  const maxAmount = parseQueryNonNegativeNumber(query.maxAmount, 'maxAmount');

  if (minAmount !== undefined || maxAmount !== undefined) {
    if (minAmount !== undefined && maxAmount !== undefined && minAmount > maxAmount) {
      throw new ApiError(400, 'minAmount cannot be greater than maxAmount');
    }
    filter.amount = {};
    if (minAmount !== undefined) filter.amount.$gte = minAmount;
    if (maxAmount !== undefined) filter.amount.$lte = maxAmount;
  }

  const dateRange = buildDateRangeFilter(query);
  if (dateRange) {
    filter.date = dateRange;
  }

  return filter;
}

async function createExpense(payload) {
  const description =
    payload.description !== undefined && payload.description !== null
      ? String(payload.description).trim()
      : '';
  const explicitTitle =
    payload.title !== undefined && payload.title !== null
      ? String(payload.title).trim()
      : '';
  const resolvedTitle = explicitTitle || description;

  if (!resolvedTitle) {
    throw new ApiError(400, 'title or description is required');
  }

  const category = validateCategory(payload.category);
  const amount = parsePositiveAmount(payload.amount, 'amount');
  const date = parseRequiredDate(payload.date, 'date');
  const paymentMethod = validatePaymentMethod(payload.paymentMethod);

  const rawReceipt = payload.receipt !== undefined ? payload.receipt : payload.referenceNumber;

  const expense = new Expense({
    title: resolvedTitle,
    category,
    amount,
    date,
    paymentMethod: paymentMethod === undefined ? null : paymentMethod,
    paidTo: payload.paidTo !== undefined && payload.paidTo !== null ? String(payload.paidTo).trim() : '',
    description,
    receipt: rawReceipt !== undefined && rawReceipt !== null ? String(rawReceipt).trim() : '',
    notes: payload.notes !== undefined && payload.notes !== null ? String(payload.notes).trim() : '',
  });

  await expense.save();
  return expense.toObject();
}

async function listExpenses(query) {
  const filter = buildExpenseFilter(query);
  const { page, limit, skip } = parsePagination(query, 10);
  const sort = parseSort(query);

  const [expenses, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses,
    pagination: {
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

async function getExpenseById(id) {
  assertValidObjectId(id, 'expense ID');

  const expense = await Expense.findById(id).lean();
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }
  return expense;
}

async function updateExpense(id, payload) {
  assertValidObjectId(id, 'expense ID');

  const expense = await Expense.findById(id);
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  if (payload.title !== undefined) {
    const trimmedTitle = payload.title === null ? '' : String(payload.title).trim();
    if (!trimmedTitle) {
      throw new ApiError(400, 'title cannot be empty');
    }
    expense.title = trimmedTitle;
  }

  if (payload.category !== undefined) {
    expense.category = validateCategory(payload.category);
  }

  if (payload.amount !== undefined) {
    expense.amount = parsePositiveAmount(payload.amount, 'amount');
  }

  if (payload.date !== undefined) {
    expense.date = parseRequiredDate(payload.date, 'date');
  }

  if (payload.paymentMethod !== undefined) {
    expense.paymentMethod = validatePaymentMethod(payload.paymentMethod);
  }

  if (payload.paidTo !== undefined) {
    expense.paidTo = payload.paidTo === null ? '' : String(payload.paidTo).trim();
  }

  if (payload.description !== undefined) {
    expense.description = payload.description === null ? '' : String(payload.description).trim();
  }

  const rawReceipt = payload.receipt !== undefined ? payload.receipt : payload.referenceNumber;
  if (rawReceipt !== undefined) {
    expense.receipt = rawReceipt === null ? '' : String(rawReceipt).trim();
  }

  if (payload.notes !== undefined) {
    expense.notes = payload.notes === null ? '' : String(payload.notes).trim();
  }

  await expense.save();
  return expense.toObject();
}

async function deleteExpense(id) {
  assertValidObjectId(id, 'expense ID');

  const deleted = await Expense.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new ApiError(404, 'Expense not found');
  }
  return deleted;
}

async function getExpenseSummary(query) {
  const dateRange = buildDateRangeFilter(query);
  const pipeline = [];

  if (dateRange) {
    pipeline.push({ $match: { date: dateRange } });
  }

  pipeline.push({
    $facet: {
      overall: [
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: '$amount' },
            totalCount: { $sum: 1 },
          },
        },
      ],
      byCategory: [
        {
          $group: {
            _id: '$category',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id',
            totalAmount: 1,
            count: 1,
          },
        },
        { $sort: { totalAmount: -1, category: 1 } },
      ],
      byMonth: [
        {
          $group: {
            _id: {
              year: { $year: { date: '$date', timezone: 'UTC' } },
              month: { $month: { date: '$date', timezone: 'UTC' } },
            },
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            year: '$_id.year',
            month: '$_id.month',
            totalAmount: 1,
            count: 1,
          },
        },
        { $sort: { year: 1, month: 1 } },
      ],
    },
  });

  const [result] = await Expense.aggregate(pipeline);
  const overall = result && result.overall && result.overall[0] ? result.overall[0] : null;
  const byCategory = (result && result.byCategory) || [];
  const rawByMonth = (result && result.byMonth) || [];

  const byMonth = rawByMonth.map((entry) => {
    const paddedMonth = String(entry.month).padStart(2, '0');
    const monthKey = `${entry.year}-${paddedMonth}`;
    const label = `${MONTH_NAMES[entry.month - 1]} ${entry.year}`;
    return {
      year: entry.year,
      month: entry.month,
      monthKey,
      label,
      totalAmount: entry.totalAmount,
      count: entry.count,
    };
  });

  const monthlyChart = byMonth.map(({ monthKey, label, totalAmount, count }) => ({
    month: monthKey,
    label,
    totalAmount,
    count,
  }));

  return {
    totalExpenses: overall ? overall.totalExpenses : 0,
    totalCount: overall ? overall.totalCount : 0,
    byCategory,
    byMonth,
    monthlyChart,
  };
}

module.exports = {
  createExpense,
  listExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
};
