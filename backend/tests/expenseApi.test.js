const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { app } = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const Expense = require('../models/Expense');

describe('Office Expense Management Backend APIs (Phase 3)', () => {
  let server;
  let baseUrl;
  const createdExpenseIds = [];
  const runTag = `EXP-${Date.now()}`;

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
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdExpenseIds.length > 0) {
      await Expense.deleteMany({ _id: { $in: createdExpenseIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('GET /api/expenses/summary handles empty datasets cleanly', async () => {
    const { status, body } = await requestJson(
      '/api/expenses/summary?startDate=2099-01-01&endDate=2099-12-31'
    );
    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data, {
      totalExpenses: 0,
      totalCount: 0,
      byCategory: [],
      byMonth: [],
      monthlyChart: [],
    });
  });

  it('POST /api/expenses creates valid expenses and rejects missing/invalid fields', async () => {
    const e1Res = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: `${runTag} December Office Rent`,
        category: 'Office Rent',
        amount: 120000,
        date: '2026-12-02T10:00:00.000Z',
        paymentMethod: 'Bank Transfer',
        paidTo: 'Landlord',
        description: `${runTag} Monthly rent for main office`,
        referenceNumber: `REF-${runTag}-01`,
        notes: 'Paid via IBFT',
      }),
    });
    assert.equal(e1Res.status, 201);
    assert.equal(e1Res.body.success, true);
    assert.equal(e1Res.body.data.amount, 120000);
    assert.equal(e1Res.body.data.receipt, `REF-${runTag}-01`);
    assert.equal(e1Res.body.data.notes, 'Paid via IBFT');
    assert.ok(e1Res.body.data.createdAt);
    assert.ok(e1Res.body.data.updatedAt);
    createdExpenseIds.push(e1Res.body.data._id);

    // Description fallback for title + Salaries category
    const e2Res = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Salaries',
        amount: 85000,
        date: '2026-12-05T09:00:00.000Z',
        paymentMethod: 'Cash',
        description: `${runTag} Staff salary payout`,
        receipt: `REF-${runTag}-02`,
      }),
    });
    assert.equal(e2Res.status, 201);
    assert.equal(e2Res.body.data.title, `${runTag} Staff salary payout`);
    createdExpenseIds.push(e2Res.body.data._id);

    // Third expense in an earlier month for summary grouping
    const e3Res = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: `${runTag} Electricity Bill`,
        category: 'Electricity',
        amount: 18500,
        date: '2026-11-15T12:00:00.000Z',
        paymentMethod: 'Card',
        description: `${runTag} IESCO meter bill`,
        receipt: `REF-${runTag}-03`,
      }),
    });
    assert.equal(e3Res.status, 201);
    createdExpenseIds.push(e3Res.body.data._id);

    // Invalid payloads
    const missingTitleAndDesc = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Electricity',
        amount: 5000,
        date: '2026-12-01',
      }),
    });
    assert.equal(missingTitleAndDesc.status, 400);

    const zeroAmount = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Invalid zero amount',
        category: 'Water',
        amount: 0,
        date: '2026-12-01',
      }),
    });
    assert.equal(zeroAmount.status, 400);

    const negativeAmount = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Invalid negative amount',
        category: 'Water',
        amount: -500,
        date: '2026-12-01',
      }),
    });
    assert.equal(negativeAmount.status, 400);

    const invalidCategory = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Invalid category',
        category: 'Luxury Travel',
        amount: 5000,
        date: '2026-12-01',
      }),
    });
    assert.equal(invalidCategory.status, 400);

    const invalidDate = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Invalid date',
        category: 'Gas',
        amount: 1200,
        date: 'not-a-date',
      }),
    });
    assert.equal(invalidDate.status, 400);

    const invalidPaymentMethod = await requestJson('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Invalid payment method',
        category: 'Gas',
        amount: 1200,
        date: '2026-12-01',
        paymentMethod: 'Crypto',
      }),
    });
    assert.equal(invalidPaymentMethod.status, 400);
  });

  it('GET /api/expenses supports pagination, search, combined filters, date ranges, and sorting', async () => {
    const page1 = await requestJson(
      `/api/expenses?search=${encodeURIComponent(runTag)}&page=1&limit=2&sortBy=amount&sortOrder=desc`
    );
    assert.equal(page1.status, 200);
    assert.equal(page1.body.success, true);
    assert.equal(page1.body.data.length, 2);
    assert.equal(page1.body.pagination.total, 3);
    assert.equal(page1.body.pagination.page, 1);
    assert.equal(page1.body.pagination.limit, 2);
    assert.equal(page1.body.pagination.totalPages, 2);
    assert.equal(page1.body.data[0].amount, 120000);
    assert.equal(page1.body.data[1].amount, 85000);

    // Search by reference number
    const refSearch = await requestJson(
      `/api/expenses?search=${encodeURIComponent(`REF-${runTag}-03`)}`
    );
    assert.equal(refSearch.status, 200);
    assert.equal(refSearch.body.data.length, 1);
    assert.equal(refSearch.body.data[0].category, 'Electricity');

    // Combined filters + inclusive YYYY-MM-DD date range
    const filtered = await requestJson(
      `/api/expenses?search=${encodeURIComponent(runTag)}&category=Office%20Rent,Salaries&paymentMethod=Cash&minAmount=50000&maxAmount=100000&startDate=2026-12-01&endDate=2026-12-05&sortBy=date&sortOrder=asc`
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.data.length, 1);
    assert.equal(filtered.body.data[0].category, 'Salaries');

    // Invalid filter & pagination checks
    const badRange = await requestJson('/api/expenses?startDate=2026-12-10&endDate=2026-12-01');
    assert.equal(badRange.status, 400);

    const badPagination = await requestJson('/api/expenses?page=0&limit=500');
    assert.equal(badPagination.status, 400);
  });

  it('GET /api/expenses/:id retrieves a single expense and handles invalid/missing IDs', async () => {
    const id = createdExpenseIds[0];
    const okRes = await requestJson(`/api/expenses/${id}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data._id, id);

    const invalidRes = await requestJson('/api/expenses/bad-object-id');
    assert.equal(invalidRes.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await requestJson(`/api/expenses/${missingId}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('PUT /api/expenses/:id updates fields, validates inputs, and advances updatedAt', async () => {
    const id = createdExpenseIds[2];
    const beforeRes = await requestJson(`/api/expenses/${id}`);
    const previousUpdatedAt = new Date(beforeRes.body.data.updatedAt).getTime();

    await new Promise((r) => setTimeout(r, 20));

    const updateRes = await requestJson(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        amount: 20000,
        category: 'Maintenance',
        notes: 'Updated to office AC & electrical maintenance',
      }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.amount, 20000);
    assert.equal(updateRes.body.data.category, 'Maintenance');
    assert.equal(updateRes.body.data.notes, 'Updated to office AC & electrical maintenance');
    assert.ok(new Date(updateRes.body.data.updatedAt).getTime() > previousUpdatedAt);

    // Reject invalid update values
    const invalidAmount = await requestJson(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ amount: -10 }),
    });
    assert.equal(invalidAmount.status, 400);

    const invalidCat = await requestJson(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ category: 'NotACategory' }),
    });
    assert.equal(invalidCat.status, 400);
  });

  it('GET /api/expenses/summary returns accurate totals, category breakdown, and monthly chart series', async () => {
    // Filter specifically to Nov–Dec 2026 for deterministic calculation
    const decRes = await requestJson(
      '/api/expenses/summary?startDate=2026-11-01&endDate=2026-12-31'
    );
    assert.equal(decRes.status, 200);
    assert.equal(decRes.body.success, true);

    // Expect at least our 3 test expenses: 120000 (Office Rent) + 85000 (Salaries) + 20000 (Maintenance) = 225000
    assert.ok(decRes.body.data.totalExpenses >= 225000);
    assert.ok(decRes.body.data.totalCount >= 3);
    assert.ok(Array.isArray(decRes.body.data.byCategory));
    assert.ok(Array.isArray(decRes.body.data.byMonth));
    assert.ok(Array.isArray(decRes.body.data.monthlyChart));

    // Narrow to exact dates of our 2 December test records
    const decOnly = await requestJson(
      '/api/expenses/summary?startDate=2026-12-02&endDate=2026-12-05'
    );
    assert.equal(decOnly.status, 200);
    assert.ok(decOnly.body.data.totalExpenses >= 205000);
    const decMonth = decOnly.body.data.monthlyChart.find((m) => m.month === '2026-12');
    assert.ok(decMonth);
    assert.equal(decMonth.label, 'Dec 2026');
    assert.ok(decMonth.totalAmount >= 205000);
  });

  it('DELETE /api/expenses/:id deletes an expense and returns 404 when missing', async () => {
    const idToDelete = createdExpenseIds.pop();
    const delRes = await requestJson(`/api/expenses/${idToDelete}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.success, true);
    assert.equal(delRes.body.data._id, idToDelete);

    const secondDel = await requestJson(`/api/expenses/${idToDelete}`, {
      method: 'DELETE',
    });
    assert.equal(secondDel.status, 404);

    const invalidDel = await requestJson('/api/expenses/not-valid-id', {
      method: 'DELETE',
    });
    assert.equal(invalidDel.status, 400);
  });
});
