const Plot = require('../models/Plot');
const PlotPriceHistory = require('../models/PlotPriceHistory');
const Expense = require('../models/Expense');
const { ApiError } = require('../middleware/errorMiddleware');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

function validateCategoryFilter(rawCategory) {
  if (rawCategory === undefined || rawCategory === '') return undefined;

  const categories = String(rawCategory)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  for (const cat of categories) {
    if (!Expense.EXPENSE_CATEGORIES.includes(cat)) {
      throw new ApiError(
        400,
        `Invalid category "${cat}". Allowed values: ${Expense.EXPENSE_CATEGORIES.join(', ')}`
      );
    }
  }

  return categories.length === 1 ? categories[0] : { $in: categories };
}

function parseActivityLimit(rawLimit, defaultLimit = 10) {
  if (rawLimit === undefined || rawLimit === '') return defaultLimit;
  const parsed = Number(rawLimit);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
    throw new ApiError(400, 'limit must be an integer between 1 and 50');
  }
  return parsed;
}

async function getOverview() {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [plotAgg, expenseAgg] = await Promise.all([
    Plot.aggregate([
      {
        $group: {
          _id: null,
          totalPlots: { $sum: 1 },
          availablePlots: {
            $sum: { $cond: [{ $eq: ['$status', 'Available'] }, 1, 0] },
          },
          reservedPlots: {
            $sum: { $cond: [{ $eq: ['$status', 'Reserved'] }, 1, 0] },
          },
          soldPlots: {
            $sum: { $cond: [{ $eq: ['$status', 'Sold'] }, 1, 0] },
          },
          unavailablePlots: {
            $sum: { $cond: [{ $eq: ['$status', 'Unavailable'] }, 1, 0] },
          },
          totalInventoryDemandValue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'Sold'] },
                    { $ne: ['$demandPrice', null] },
                  ],
                },
                '$demandPrice',
                0,
              ],
            },
          },
          totalSoldValue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'Sold'] },
                    { $ne: ['$soldPrice', null] },
                  ],
                },
                '$soldPrice',
                0,
              ],
            },
          },
          plotsWithUnknownProject: {
            $sum: { $cond: [{ $eq: ['$projectId', null] }, 1, 0] },
          },
          plotsWithMissingPrice: {
            $sum: {
              $cond: [
                {
                  $or: [
                    {
                      $and: [
                        { $ne: ['$status', 'Sold'] },
                        { $eq: ['$demandPrice', null] },
                      ],
                    },
                    {
                      $and: [
                        { $eq: ['$status', 'Sold'] },
                        { $eq: ['$soldPrice', null] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Expense.aggregate([
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: '$amount' },
          currentMonthExpenses: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ['$date', monthStart] },
                    { $lt: ['$date', nextMonthStart] },
                  ],
                },
                '$amount',
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const plotStats = plotAgg[0] || {};
  const expenseStats = expenseAgg[0] || {};

  return {
    plotStatistics: {
      totalPlots: plotStats.totalPlots || 0,
      availablePlots: plotStats.availablePlots || 0,
      reservedPlots: plotStats.reservedPlots || 0,
      soldPlots: plotStats.soldPlots || 0,
      unavailablePlots: plotStats.unavailablePlots || 0,
    },
    financialStatistics: {
      totalInventoryDemandValue: plotStats.totalInventoryDemandValue || 0,
      totalSoldValue: plotStats.totalSoldValue || 0,
      totalExpenses: expenseStats.totalExpenses || 0,
      currentMonthExpenses: expenseStats.currentMonthExpenses || 0,
    },
    inventoryCompleteness: {
      plotsWithUnknownProject: plotStats.plotsWithUnknownProject || 0,
      plotsWithMissingPrice: plotStats.plotsWithMissingPrice || 0,
    },
  };
}

async function getInventoryAnalytics() {
  const [result] = await Plot.aggregate([
    {
      $lookup: {
        from: 'projects',
        localField: 'projectId',
        foreignField: '_id',
        as: 'projectDoc',
      },
    },
    {
      $unwind: {
        path: '$projectDoc',
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        projectName: { $ifNull: ['$projectDoc.name', 'Unspecified Project'] },
      },
    },
    {
      $facet: {
        byProject: [
          {
            $group: {
              _id: {
                projectId: '$projectId',
                projectName: '$projectName',
              },
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              projectId: '$_id.projectId',
              projectName: '$_id.projectName',
              count: 1,
            },
          },
          { $sort: { count: -1, projectName: 1 } },
        ],
        byStatus: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              status: '$_id',
              count: 1,
            },
          },
          { $sort: { count: -1, status: 1 } },
        ],
        byAreaType: [
          {
            $group: {
              _id: { $ifNull: ['$areaType', 'Unspecified Area Type'] },
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              areaType: '$_id',
              count: 1,
            },
          },
          { $sort: { count: -1, areaType: 1 } },
        ],
        byCategory: [
          { $unwind: '$categories' },
          {
            $group: {
              _id: '$categories',
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              category: '$_id',
              count: 1,
            },
          },
          { $sort: { count: -1, category: 1 } },
        ],
        availableByProject: [
          { $match: { status: 'Available' } },
          {
            $group: {
              _id: {
                projectId: '$projectId',
                projectName: '$projectName',
              },
              availableCount: { $sum: 1 },
              pricedCount: {
                $sum: { $cond: [{ $ne: ['$demandPrice', null] }, 1, 0] },
              },
              totalDemandValue: {
                $sum: { $ifNull: ['$demandPrice', 0] },
              },
            },
          },
          {
            $project: {
              _id: 0,
              projectId: '$_id.projectId',
              projectName: '$_id.projectName',
              availableCount: 1,
              pricedCount: 1,
              totalDemandValue: 1,
            },
          },
          { $sort: { availableCount: -1, projectName: 1 } },
        ],
      },
    },
  ]);

  return {
    byProject: (result && result.byProject) || [],
    byStatus: (result && result.byStatus) || [],
    byAreaType: (result && result.byAreaType) || [],
    byCategory: (result && result.byCategory) || [],
    availableByProject: (result && result.availableByProject) || [],
  };
}

async function getExpenseAnalytics(query) {
  const startDate = parseFilterDate(query.startDate, 'startDate', false);
  const endDate = parseFilterDate(query.endDate, 'endDate', true);

  if (startDate && endDate && startDate > endDate) {
    throw new ApiError(400, 'startDate cannot be after endDate');
  }

  const categoryFilter = validateCategoryFilter(query.category);
  const match = {};

  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }
  if (categoryFilter) {
    match.category = categoryFilter;
  }

  const pipeline = [];
  if (Object.keys(match).length > 0) {
    pipeline.push({ $match: match });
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

async function getRecentActivity(query) {
  const limit = parseActivityLimit(query.limit, 10);

  const [recentPlots, recentHistory, recentExpenses] = await Promise.all([
    Plot.find()
      .populate('projectId', 'name')
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('plotNumber projectId block sector status demandPrice createdAt')
      .lean(),
    PlotPriceHistory.find()
      .populate({
        path: 'plotId',
        select: 'plotNumber projectId block sector',
        populate: { path: 'projectId', select: 'name' },
      })
      .sort({ changedAt: -1, createdAt: -1 })
      .limit(limit)
      .lean(),
    Expense.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('title category amount date paymentMethod receipt createdAt')
      .lean(),
  ]);

  const formattedPlots = recentPlots.map((plot) => ({
    type: 'PLOT_ADDED',
    timestamp: plot.createdAt,
    entityId: String(plot._id),
    summary: `Plot ${plot.plotNumber} added (${plot.status})`,
    metadata: {
      plotNumber: plot.plotNumber,
      projectName: plot.projectId ? plot.projectId.name : 'Unspecified Project',
      block: plot.block,
      sector: plot.sector,
      status: plot.status,
      demandPrice: plot.demandPrice,
    },
  }));

  const formattedHistory = recentHistory.map((entry) => {
    const plot = entry.plotId;
    const plotNumber = plot ? plot.plotNumber : 'Unknown Plot';
    const projectName = plot && plot.projectId ? plot.projectId.name : 'Unspecified Project';
    const isSold = entry.eventType === 'SOLD';

    return {
      type: isSold ? 'PLOT_SOLD' : 'PRICE_UPDATED',
      timestamp: entry.changedAt || entry.createdAt,
      entityId: String(entry._id),
      summary: isSold
        ? `Plot ${plotNumber} marked Sold for PKR ${entry.salePrice}`
        : `Plot ${plotNumber} demand price updated from ${entry.oldPrice} to ${entry.newPrice}`,
      metadata: {
        plotId: plot ? String(plot._id) : null,
        plotNumber,
        projectName,
        eventType: entry.eventType,
        oldPrice: entry.oldPrice,
        newPrice: entry.newPrice,
        salePrice: entry.salePrice,
        note: entry.note,
      },
    };
  });

  const formattedExpenses = recentExpenses.map((expense) => ({
    type: 'EXPENSE_RECORDED',
    timestamp: expense.createdAt,
    entityId: String(expense._id),
    summary: `${expense.category} expense recorded: ${expense.title} (PKR ${expense.amount})`,
    metadata: {
      title: expense.title,
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
      paymentMethod: expense.paymentMethod,
      receipt: expense.receipt,
    },
  }));

  const activities = [...formattedPlots, ...formattedHistory, ...formattedExpenses]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);

  return {
    activities,
    recentPlots: formattedPlots,
    recentPriceHistory: formattedHistory,
    recentExpenses: formattedExpenses,
  };
}

module.exports = {
  getOverview,
  getInventoryAnalytics,
  getExpenseAnalytics,
  getRecentActivity,
};
