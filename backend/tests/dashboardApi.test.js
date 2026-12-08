const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { app } = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const Project = require('../models/Project');
const Plot = require('../models/Plot');
const PlotPriceHistory = require('../models/PlotPriceHistory');
const Expense = require('../models/Expense');
const dashboardService = require('../services/dashboardService');

describe('Dashboard Analytics APIs (Phase 4)', () => {
  let server;
  let baseUrl;
  let vintageProjectId;
  const createdPlotIds = [];
  const createdExpenseIds = [];
  const runTag = `DASH-${Date.now()}`;

  async function requestJson(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  before(async () => {
    await connectDB();
    const vintage = await Project.findOne({ name: 'Vintage Estate' }).lean();
    assert.ok(vintage, 'Expected seeded project "Vintage Estate" to exist');
    vintageProjectId = String(vintage._id);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdPlotIds.length > 0) {
      await PlotPriceHistory.deleteMany({ plotId: { $in: createdPlotIds } });
      await Plot.deleteMany({ _id: { $in: createdPlotIds } });
    }
    if (createdExpenseIds.length > 0) {
      await Expense.deleteMany({ _id: { $in: createdExpenseIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('GET /api/dashboard/overview matches seeded baseline and updates accurately with test plots, sales, and expenses', async () => {
    const baseOverview = await requestJson('/api/dashboard/overview');
    assert.equal(baseOverview.status, 200);
    assert.equal(baseOverview.body.success, true);

    const baseData = baseOverview.body.data;
    assert.equal(baseData.plotStatistics.totalPlots, 35);
    assert.equal(baseData.plotStatistics.availablePlots, 33);
    assert.equal(baseData.plotStatistics.reservedPlots, 0);
    assert.equal(baseData.plotStatistics.soldPlots, 2);
    assert.equal(baseData.plotStatistics.unavailablePlots, 0);
    assert.equal(baseData.financialStatistics.totalSoldValue, 17300000);
    assert.equal(baseData.inventoryCompleteness.plotsWithUnknownProject, 19);
    assert.equal(baseData.inventoryCompleteness.plotsWithMissingPrice, 1);

    const baseDemand = baseData.financialStatistics.totalInventoryDemandValue;

    // 1. Available plot with demandPrice
    const pAvail = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: vintageProjectId,
        plotNumber: `${runTag}-AVAIL`,
        sizeMarla: 5,
        areaType: 'Possession Area',
        demandPrice: 15000000,
        categories: ['Corner'],
      }),
    });
    assert.equal(pAvail.status, 201);
    createdPlotIds.push(pAvail.body.data._id);

    // 2. Reserved plot with unknown project and missing demandPrice
    const pReserved = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: null,
        plotNumber: `${runTag}-RES`,
        status: 'Reserved',
        demandPrice: null,
      }),
    });
    assert.equal(pReserved.status, 201);
    createdPlotIds.push(pReserved.body.data._id);

    // 3. Unavailable plot with demandPrice
    const pUnavail = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: vintageProjectId,
        plotNumber: `${runTag}-UNAVAIL`,
        status: 'Unavailable',
        demandPrice: 5000000,
      }),
    });
    assert.equal(pUnavail.status, 201);
    createdPlotIds.push(pUnavail.body.data._id);

    // 4. Plot updated in price and then sold (demandPrice must NOT pollute totalInventoryDemandValue; soldPrice must be used)
    const pSoldFlow = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: vintageProjectId,
        plotNumber: `${runTag}-SOLD`,
        demandPrice: 12000000,
      }),
    });
    assert.equal(pSoldFlow.status, 201);
    const soldPlotId = pSoldFlow.body.data._id;
    createdPlotIds.push(soldPlotId);

    const priceUpdate = await requestJson(`/api/plots/${soldPlotId}`, {
      method: 'PUT',
      body: JSON.stringify({ demandPrice: 14000000, priceNote: 'Pre-sale hike' }),
    });
    assert.equal(priceUpdate.status, 200);

    const markSold = await requestJson(`/api/plots/${soldPlotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Sold', soldPrice: 13500000, note: 'Sold deal' }),
    });
    assert.equal(markSold.status, 200);

    // 5. Expenses: current UTC month + earlier month
    const now = new Date();
    const currentMonthDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 10, 0, 0));
    const earlierMonthDate = new Date(Date.UTC(2025, 0, 15, 10, 0, 0));

    const exp1 = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: `${runTag} Current Month Rent`,
        category: 'Office Rent',
        amount: 45000,
        date: currentMonthDate.toISOString(),
      }),
    });
    assert.equal(exp1.status, 201);
    createdExpenseIds.push(exp1.body.data._id);

    const exp2 = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: `${runTag} Past Electricity`,
        category: 'Electricity',
        amount: 15000,
        date: earlierMonthDate.toISOString(),
      }),
    });
    assert.equal(exp2.status, 201);
    createdExpenseIds.push(exp2.body.data._id);

    const updatedOverview = await requestJson('/api/dashboard/overview');
    assert.equal(updatedOverview.status, 200);
    const ov = updatedOverview.body.data;

    assert.equal(ov.plotStatistics.totalPlots, 39);
    assert.equal(ov.plotStatistics.availablePlots, 34);
    assert.equal(ov.plotStatistics.reservedPlots, 1);
    assert.equal(ov.plotStatistics.soldPlots, 3);
    assert.equal(ov.plotStatistics.unavailablePlots, 1);

    assert.equal(
      ov.financialStatistics.totalInventoryDemandValue,
      baseDemand + 15000000 + 5000000
    );
    assert.equal(ov.financialStatistics.totalSoldValue, 17300000 + 13500000);
    assert.equal(ov.financialStatistics.totalExpenses, 60000);
    assert.equal(ov.financialStatistics.currentMonthExpenses, 45000);

    assert.equal(ov.inventoryCompleteness.plotsWithUnknownProject, 20);
    assert.equal(ov.inventoryCompleteness.plotsWithMissingPrice, 2);
  });

  it('GET /api/dashboard/inventory returns accurate project, status, area-type, category, and available groupings', async () => {
    const res = await requestJson('/api/dashboard/inventory');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const { byProject, byStatus, byAreaType, byCategory, availableByProject } = res.body.data;

    const unspecifiedProject = byProject.find((p) => p.projectName === 'Unspecified Project');
    assert.ok(unspecifiedProject);
    assert.equal(unspecifiedProject.projectId, null);
    assert.equal(unspecifiedProject.count, 20);

    const vintageGroup = byProject.find((p) => p.projectName === 'Vintage Estate');
    assert.ok(vintageGroup);
    assert.equal(vintageGroup.count, 12);

    const soldStatus = byStatus.find((s) => s.status === 'Sold');
    assert.equal(soldStatus.count, 3);

    const unspecifiedArea = byAreaType.find((a) => a.areaType === 'Unspecified Area Type');
    assert.ok(unspecifiedArea);
    assert.ok(unspecifiedArea.count >= 20);

    const cornerCat = byCategory.find((c) => c.category === 'Corner');
    assert.ok(cornerCat);
    assert.ok(cornerCat.count >= 1);

    const availUnspecified = availableByProject.find(
      (p) => p.projectName === 'Unspecified Project'
    );
    assert.ok(availUnspecified);
    assert.equal(availUnspecified.availableCount, 17);
  });

  it('GET /api/dashboard/expenses supports date/category filtering, monthly summaries, and validation', async () => {
    const allExp = await requestJson('/api/dashboard/expenses');
    assert.equal(allExp.status, 200);
    assert.equal(allExp.body.data.totalExpenses, 60000);
    assert.equal(allExp.body.data.totalCount, 2);
    assert.equal(allExp.body.data.byCategory.length, 2);
    assert.equal(allExp.body.data.byMonth.length, 2);
    assert.equal(allExp.body.data.monthlyChart.length, 2);

    const filteredCat = await requestJson(
      '/api/dashboard/expenses?category=Electricity&startDate=2025-01-01&endDate=2025-01-31'
    );
    assert.equal(filteredCat.status, 200);
    assert.equal(filteredCat.body.data.totalExpenses, 15000);
    assert.equal(filteredCat.body.data.totalCount, 1);
    assert.equal(filteredCat.body.data.monthlyChart[0].month, '2025-01');

    const emptyRange = await requestJson(
      '/api/dashboard/expenses?startDate=2099-01-01&endDate=2099-12-31'
    );
    assert.equal(emptyRange.status, 200);
    assert.deepEqual(emptyRange.body.data, {
      totalExpenses: 0,
      totalCount: 0,
      byCategory: [],
      byMonth: [],
      monthlyChart: [],
    });

    const badDate = await requestJson('/api/dashboard/expenses?startDate=2026-12-10&endDate=2026-12-01');
    assert.equal(badDate.status, 400);

    const badCategory = await requestJson('/api/dashboard/expenses?category=UnknownCategory');
    assert.equal(badCategory.status, 400);
  });

  it('GET /api/dashboard/recent-activity returns sorted activities within requested limit', async () => {
    const res = await requestJson('/api/dashboard/recent-activity?limit=5');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const { activities, recentPlots, recentPriceHistory, recentExpenses } = res.body.data;
    assert.ok(activities.length <= 5);
    assert.ok(recentPlots.length <= 5);
    assert.ok(recentPriceHistory.length <= 5);
    assert.ok(recentExpenses.length <= 5);

    // Verify descending chronological ordering
    for (let i = 1; i < activities.length; i++) {
      const prevTs = new Date(activities[i - 1].timestamp).getTime();
      const currTs = new Date(activities[i].timestamp).getTime();
      assert.ok(prevTs >= currTs, 'Expected activities to be sorted descending by timestamp');
    }

    const largerRes = await requestJson('/api/dashboard/recent-activity?limit=20');
    assert.equal(largerRes.status, 200);
    const types = new Set(largerRes.body.data.activities.map((a) => a.type));
    assert.ok(types.has('PLOT_ADDED'));
    assert.ok(types.has('PRICE_UPDATED'));
    assert.ok(types.has('PLOT_SOLD'));
    assert.ok(types.has('EXPENSE_RECORDED'));

    const badLimit = await requestJson('/api/dashboard/recent-activity?limit=100');
    assert.equal(badLimit.status, 400);
  });

  it('Dashboard service returns valid zero totals and empty arrays when collections are empty', async () => {
    const origPlotAgg = Plot.aggregate;
    const origExpenseAgg = Expense.aggregate;
    const origPlotFind = Plot.find;
    const origHistoryFind = PlotPriceHistory.find;
    const origExpenseFind = Expense.find;

    try {
      Plot.aggregate = async () => [];
      Expense.aggregate = async () => [];

      const emptyChain = {
        populate() { return this; },
        sort() { return this; },
        limit() { return this; },
        select() { return this; },
        lean: async () => [],
      };
      Plot.find = () => emptyChain;
      PlotPriceHistory.find = () => emptyChain;
      Expense.find = () => emptyChain;

      const overview = await dashboardService.getOverview();
      assert.deepEqual(overview, {
        plotStatistics: {
          totalPlots: 0,
          availablePlots: 0,
          reservedPlots: 0,
          soldPlots: 0,
          unavailablePlots: 0,
        },
        financialStatistics: {
          totalInventoryDemandValue: 0,
          totalSoldValue: 0,
          totalExpenses: 0,
          currentMonthExpenses: 0,
        },
        inventoryCompleteness: {
          plotsWithUnknownProject: 0,
          plotsWithMissingPrice: 0,
        },
      });

      const inventory = await dashboardService.getInventoryAnalytics();
      assert.deepEqual(inventory, {
        byProject: [],
        byStatus: [],
        byAreaType: [],
        byCategory: [],
        availableByProject: [],
      });

      const expenses = await dashboardService.getExpenseAnalytics({});
      assert.deepEqual(expenses, {
        totalExpenses: 0,
        totalCount: 0,
        byCategory: [],
        byMonth: [],
        monthlyChart: [],
      });

      const activity = await dashboardService.getRecentActivity({});
      assert.deepEqual(activity, {
        activities: [],
        recentPlots: [],
        recentPriceHistory: [],
        recentExpenses: [],
      });
    } finally {
      Plot.aggregate = origPlotAgg;
      Expense.aggregate = origExpenseAgg;
      Plot.find = origPlotFind;
      PlotPriceHistory.find = origHistoryFind;
      Expense.find = origExpenseFind;
    }
  });
});
