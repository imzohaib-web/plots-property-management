const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { app } = require('../server');
const { connectDB, disconnectDB } = require('../config/db');
const Project = require('../models/Project');
const Plot = require('../models/Plot');
const PlotPriceHistory = require('../models/PlotPriceHistory');

describe('Plot Management Backend APIs (Phase 2)', () => {
  let server;
  let baseUrl;
  let vintageProjectId;
  const createdPlotIds = [];
  const runTag = Date.now();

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
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
  });

  it('GET /api/health returns service status', async () => {
    const { status, body } = await requestJson('/api/health');
    assert.equal(status, 200);
    assert.equal(body.success, true);
  });

  it('POST /api/plots creates plots (with project and unspecified project) and rejects duplicates/invalid input', async () => {
    const p1Res = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: vintageProjectId,
        block: 'Test Block',
        sector: 'T1',
        plotNumber: `TEST-${runTag}-A`,
        sizeMarla: 10,
        areaType: 'Possession Area',
        demandPrice: 20000000,
        categories: ['Corner', '50 ft Road'],
        roadWidth: 50,
        description: 'Temporary integration test plot A',
      }),
    });
    assert.equal(p1Res.status, 201);
    assert.equal(p1Res.body.success, true);
    assert.equal(p1Res.body.data.plotNumber, `TEST-${runTag}-A`);
    assert.equal(p1Res.body.data.status, 'Available');
    assert.equal(p1Res.body.data.projectId.name, 'Vintage Estate');
    createdPlotIds.push(p1Res.body.data._id);

    const p2Res = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: null,
        plotNumber: `TEST-${runTag}-B`,
        sizeMarla: 5,
        demandPrice: 9000000,
        categories: ['Pair'],
      }),
    });
    assert.equal(p2Res.status, 201);
    assert.equal(p2Res.body.data.projectId, null);
    createdPlotIds.push(p2Res.body.data._id);

    // Duplicate identity should return 409
    const dupRes = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({
        projectId: vintageProjectId,
        block: 'Test Block',
        sector: 'T1',
        plotNumber: `TEST-${runTag}-A`,
        demandPrice: 21000000,
      }),
    });
    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.success, false);

    // Invalid input checks
    const missingPlotNum = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({ sizeMarla: 5 }),
    });
    assert.equal(missingPlotNum.status, 400);

    const negativePrice = await requestJson('/api/plots', {
      method: 'POST',
      body: JSON.stringify({ plotNumber: `TEST-${runTag}-NEG`, demandPrice: -100 }),
    });
    assert.equal(negativePrice.status, 400);
  });

  it('GET /api/plots retrieves paginated results, searches by plotNumber, and filters unspecified projectId and multiple criteria', async () => {
    const allRes = await requestJson('/api/plots?page=1&limit=10');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.success, true);
    assert.equal(allRes.body.data.length, 10);
    assert.ok(allRes.body.pagination.total >= 37);
    assert.equal(allRes.body.pagination.page, 1);
    assert.equal(allRes.body.pagination.limit, 10);
    assert.ok(allRes.body.pagination.totalPages >= 4);

    // Search by plotNumber (both seeded and test)
    const searchRes = await requestJson(`/api/plots?search=${encodeURIComponent(`TEST-${runTag}`)}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 2);

    // Unknown/unspecified projectId remains searchable
    const unspecRes = await requestJson('/api/plots?projectId=unspecified&limit=50');
    assert.equal(unspecRes.status, 200);
    assert.ok(unspecRes.body.data.length >= 20);
    assert.ok(unspecRes.body.data.every((p) => p.projectId === null));

    // Multiple filters together on seeded + test data
    const multiFilter = await requestJson(
      `/api/plots?projectId=${vintageProjectId}&block=I%20Block&sector=P1&areaType=Possession%20Area&categories=Corner,50%20ft%20Road&roadWidth=50&minPrice=9000000&maxPrice=11000000&status=Available&sortBy=demandPrice&sortOrder=asc`
    );
    assert.equal(multiFilter.status, 200);
    assert.equal(multiFilter.body.data.length, 1);
    assert.equal(multiFilter.body.data[0].plotNumber, '83');
  });

  it('GET /api/plots/:id handles valid, invalid, and missing IDs', async () => {
    const plotId = createdPlotIds[0];
    const okRes = await requestJson(`/api/plots/${plotId}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data._id, plotId);

    const invalidRes = await requestJson('/api/plots/not-an-object-id');
    assert.equal(invalidRes.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await requestJson(`/api/plots/${missingId}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('PUT /api/plots/:id records PRICE_UPDATED only when demandPrice changes and rolls back on failure', async () => {
    const plotId = createdPlotIds[0];

    // 1. Update demandPrice -> should create PRICE_UPDATED
    const update1 = await requestJson(`/api/plots/${plotId}`, {
      method: 'PUT',
      body: JSON.stringify({
        demandPrice: 22500000,
        priceNote: 'Market adjustment',
      }),
    });
    assert.equal(update1.status, 200);
    assert.equal(update1.body.data.demandPrice, 22500000);

    // 2. Update description with identical demandPrice -> should NOT add history
    const update2 = await requestJson(`/api/plots/${plotId}`, {
      method: 'PUT',
      body: JSON.stringify({
        demandPrice: 22500000,
        description: 'Updated description only',
      }),
    });
    assert.equal(update2.status, 200);

    // 3. Transaction rollback test: pass new demandPrice + invalid areaType -> neither plot nor history should change
    const failedUpdate = await requestJson(`/api/plots/${plotId}`, {
      method: 'PUT',
      body: JSON.stringify({
        demandPrice: 25000000,
        areaType: 'Invalid Area Type',
      }),
    });
    assert.equal(failedUpdate.status, 400);

    const afterFail = await requestJson(`/api/plots/${plotId}`);
    assert.equal(afterFail.body.data.demandPrice, 22500000);

    const historyRes = await requestJson(`/api/plots/${plotId}/history`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.length, 1);
    assert.equal(historyRes.body.data[0].eventType, 'PRICE_UPDATED');
    assert.equal(historyRes.body.data[0].oldPrice, 20000000);
    assert.equal(historyRes.body.data[0].newPrice, 22500000);
    assert.equal(historyRes.body.data[0].note, 'Market adjustment');
  });

  it('PATCH /api/plots/:id/status handles transitions, Sold requirements, duplicate prevention, and guards against reverting Sold plots', async () => {
    const plotId = createdPlotIds[0];

    // Reserve -> Available
    const reserveRes = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Reserved' }),
    });
    assert.equal(reserveRes.status, 200);
    assert.equal(reserveRes.body.data.status, 'Reserved');

    // Invalid status rejected
    const badStatus = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PendingReview' }),
    });
    assert.equal(badStatus.status, 400);

    // Sold without soldPrice rejected
    const soldMissingPrice = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Sold' }),
    });
    assert.equal(soldMissingPrice.status, 400);

    // Valid Sold transition
    const soldRes = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Sold',
        soldPrice: 22000000,
        note: 'Final buyer deal closed',
      }),
    });
    assert.equal(soldRes.status, 200);
    assert.equal(soldRes.body.data.status, 'Sold');
    assert.equal(soldRes.body.data.soldPrice, 22000000);
    assert.ok(soldRes.body.data.soldAt);

    // Prevent duplicate SOLD history
    const dupSoldRes = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Sold', soldPrice: 23000000 }),
    });
    assert.equal(dupSoldRes.status, 409);

    // Prevent reverting Sold back to Available via PATCH or PUT
    const revertPatch = await requestJson(`/api/plots/${plotId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Available' }),
    });
    assert.equal(revertPatch.status, 400);

    const revertPut = await requestJson(`/api/plots/${plotId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Available' }),
    });
    assert.equal(revertPut.status, 400);

    // Verify full history: 1 SOLD + 1 PRICE_UPDATED
    const historyRes = await requestJson(`/api/plots/${plotId}/history`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.length, 2);
    const eventTypes = historyRes.body.data.map((h) => h.eventType);
    assert.ok(eventTypes.includes('SOLD'));
    assert.ok(eventTypes.includes('PRICE_UPDATED'));
    const soldEntry = historyRes.body.data.find((h) => h.eventType === 'SOLD');
    assert.equal(soldEntry.salePrice, 22000000);
    assert.equal(soldEntry.oldPrice, 22500000);
  });
});
