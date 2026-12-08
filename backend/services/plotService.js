const mongoose = require('mongoose');
const Plot = require('../models/Plot');
const Project = require('../models/Project');
const PlotPriceHistory = require('../models/PlotPriceHistory');
const { ApiError } = require('../middleware/errorMiddleware');

const ALLOWED_SORT_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'demandPrice',
  'sizeMarla',
  'plotNumber',
  'roadWidth',
  'inventoryDate',
  'soldPrice',
  'soldAt',
]);

const UNSPECIFIED_TOKENS = new Set(['unspecified', 'null', 'none']);

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isUnspecifiedToken(value) {
  if (value === null) return true;
  if (typeof value !== 'string') return false;
  return UNSPECIFIED_TOKENS.has(value.trim().toLowerCase());
}

function assertValidObjectId(id, label = 'ID') {
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

function parseOptionalNonNegativeNumber(value, fieldName) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;

  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new ApiError(400, `${fieldName} must be a valid non-negative number`);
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

function parseOptionalDate(value, fieldName) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `${fieldName} must be a valid date`);
  }
  return parsed;
}

function parseCategoriesInput(value) {
  if (value === undefined) return undefined;
  if (value === null) return [];
  if (!Array.isArray(value)) {
    throw new ApiError(400, 'categories must be an array of strings');
  }
  return value.map((item) => String(item).trim()).filter(Boolean);
}

async function resolveProjectId(rawProjectId, session = null) {
  if (rawProjectId === undefined) return undefined;
  if (rawProjectId === null || rawProjectId === '') return null;

  assertValidObjectId(rawProjectId, 'projectId');
  const query = Project.exists({ _id: rawProjectId });
  if (session) query.session(session);

  const exists = await query;
  if (!exists) {
    throw new ApiError(404, 'Referenced project does not exist');
  }
  return new mongoose.Types.ObjectId(rawProjectId);
}

function validateSalePrice(soldPrice) {
  if (typeof soldPrice !== 'number' || !Number.isFinite(soldPrice) || soldPrice <= 0) {
    throw new ApiError(400, 'A valid positive soldPrice is required when marking a plot as Sold');
  }
}

/**
 * Transitions a plot to Sold and appends a single SOLD history entry.
 * Guards against reverting Sold plots or recording duplicate SOLD entries.
 */
async function applySaleTransition({ plot, soldPrice, soldAt, note = '', session }) {
  validateSalePrice(soldPrice);

  const existingSaleRecord = await PlotPriceHistory.exists({
    plotId: plot._id,
    eventType: 'SOLD',
  }).session(session);

  if (plot.status === 'Sold' || existingSaleRecord) {
    throw new ApiError(409, 'Plot is already sold and cannot have duplicate sale history entries');
  }

  const resolvedSoldAt = soldAt ? parseOptionalDate(soldAt, 'soldAt') : new Date();
  const previousDemandPrice = plot.demandPrice;

  plot.status = 'Sold';
  plot.soldPrice = soldPrice;
  plot.soldAt = resolvedSoldAt;

  await plot.save({ session });

  await PlotPriceHistory.create(
    [
      {
        plotId: plot._id,
        eventType: 'SOLD',
        oldPrice: previousDemandPrice,
        salePrice: soldPrice,
        note: typeof note === 'string' ? note.trim() : '',
        changedAt: resolvedSoldAt,
      },
    ],
    { session }
  );
}

function buildPlotFilter(query) {
  const filter = {};
  const andConditions = [];

  const searchTerm = typeof query.search === 'string' ? query.search.trim() : '';
  const plotNumberTerm = typeof query.plotNumber === 'string' ? query.plotNumber.trim() : '';

  if (searchTerm) {
    andConditions.push({
      plotNumber: { $regex: escapeRegex(searchTerm), $options: 'i' },
    });
  }
  if (plotNumberTerm) {
    andConditions.push({
      plotNumber: { $regex: escapeRegex(plotNumberTerm), $options: 'i' },
    });
  }

  if (query.projectId !== undefined && query.projectId !== '') {
    if (isUnspecifiedToken(query.projectId)) {
      filter.projectId = null;
    } else {
      assertValidObjectId(query.projectId, 'projectId');
      filter.projectId = new mongoose.Types.ObjectId(query.projectId);
    }
  }

  if (query.block !== undefined && query.block !== '') {
    const blockVal = String(query.block).trim();
    filter.block = isUnspecifiedToken(blockVal)
      ? null
      : { $regex: `^${escapeRegex(blockVal)}$`, $options: 'i' };
  }

  if (query.sector !== undefined && query.sector !== '') {
    const sectorVal = String(query.sector).trim();
    filter.sector = isUnspecifiedToken(sectorVal)
      ? null
      : { $regex: `^${escapeRegex(sectorVal)}$`, $options: 'i' };
  }

  const sizeMarla = parseQueryNonNegativeNumber(query.sizeMarla, 'sizeMarla');
  const minSize = parseQueryNonNegativeNumber(query.minSize, 'minSize');
  const maxSize = parseQueryNonNegativeNumber(query.maxSize, 'maxSize');

  if (sizeMarla !== undefined) {
    filter.sizeMarla = sizeMarla;
  } else if (minSize !== undefined || maxSize !== undefined) {
    if (minSize !== undefined && maxSize !== undefined && minSize > maxSize) {
      throw new ApiError(400, 'minSize cannot be greater than maxSize');
    }
    filter.sizeMarla = {};
    if (minSize !== undefined) filter.sizeMarla.$gte = minSize;
    if (maxSize !== undefined) filter.sizeMarla.$lte = maxSize;
  }

  if (query.areaType !== undefined && query.areaType !== '') {
    const areaTypeVal = String(query.areaType).trim();
    if (isUnspecifiedToken(areaTypeVal)) {
      filter.areaType = null;
    } else {
      if (!Plot.AREA_TYPES.includes(areaTypeVal)) {
        throw new ApiError(400, `Invalid areaType. Allowed values: ${Plot.AREA_TYPES.join(', ')}`);
      }
      filter.areaType = areaTypeVal;
    }
  }

  const rawCategories = [];
  if (query.category) rawCategories.push(query.category);
  if (query.categories) {
    if (Array.isArray(query.categories)) {
      rawCategories.push(...query.categories);
    } else {
      rawCategories.push(query.categories);
    }
  }
  const categoryList = rawCategories
    .flatMap((entry) => String(entry).split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  if (categoryList.length > 0) {
    for (const cat of categoryList) {
      andConditions.push({
        categories: { $regex: `^${escapeRegex(cat)}$`, $options: 'i' },
      });
    }
  }

  if (query.roadWidth !== undefined && query.roadWidth !== '') {
    if (isUnspecifiedToken(query.roadWidth)) {
      filter.roadWidth = null;
    } else {
      filter.roadWidth = parseQueryNonNegativeNumber(query.roadWidth, 'roadWidth');
    }
  }

  const minPrice = parseQueryNonNegativeNumber(
    query.minPrice ?? query.minDemandPrice,
    'minPrice'
  );
  const maxPrice = parseQueryNonNegativeNumber(
    query.maxPrice ?? query.maxDemandPrice,
    'maxPrice'
  );

  if (minPrice !== undefined || maxPrice !== undefined) {
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ApiError(400, 'minPrice cannot be greater than maxPrice');
    }
    filter.demandPrice = {};
    if (minPrice !== undefined) filter.demandPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.demandPrice.$lte = maxPrice;
  }

  if (query.status !== undefined && query.status !== '') {
    const statusList = String(query.status)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const status of statusList) {
      if (!Plot.PLOT_STATUSES.includes(status)) {
        throw new ApiError(
          400,
          `Invalid status "${status}". Allowed values: ${Plot.PLOT_STATUSES.join(', ')}`
        );
      }
    }

    filter.status = statusList.length === 1 ? statusList[0] : { $in: statusList };
  }

  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  return filter;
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
  const sortBy = query.sortBy ? String(query.sortBy).trim() : 'createdAt';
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

  return { [sortBy]: sortOrderRaw === 'asc' ? 1 : -1, _id: 1 };
}

async function createPlot(payload) {
  const plotNumber =
    typeof payload.plotNumber === 'string' ? payload.plotNumber.trim() : '';
  if (!plotNumber) {
    throw new ApiError(400, 'plotNumber is required');
  }

  const projectId = await resolveProjectId(payload.projectId);
  const sizeMarla = parseOptionalNonNegativeNumber(payload.sizeMarla, 'sizeMarla');
  const demandPrice = parseOptionalNonNegativeNumber(payload.demandPrice, 'demandPrice');
  const roadWidth = parseOptionalNonNegativeNumber(payload.roadWidth, 'roadWidth');
  const categories = parseCategoriesInput(payload.categories);
  const inventoryDate = parseOptionalDate(payload.inventoryDate, 'inventoryDate');
  const status = payload.status !== undefined ? String(payload.status).trim() : 'Available';

  if (!Plot.PLOT_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Invalid status "${status}". Allowed values: ${Plot.PLOT_STATUSES.join(', ')}`
    );
  }

  if (status === 'Sold') {
    const soldPrice = parseOptionalNonNegativeNumber(payload.soldPrice, 'soldPrice');
    validateSalePrice(soldPrice);

    const session = await mongoose.startSession();
    let createdPlot;
    try {
      await session.withTransaction(async () => {
        const soldAt = payload.soldAt ? parseOptionalDate(payload.soldAt, 'soldAt') : new Date();
        const plot = new Plot({
          projectId: projectId ?? null,
          block: payload.block ?? null,
          sector: payload.sector ?? null,
          plotNumber,
          sizeMarla: sizeMarla ?? null,
          areaType: payload.areaType ?? null,
          demandPrice: demandPrice ?? null,
          categories: categories ?? [],
          roadWidth: roadWidth ?? null,
          status: 'Sold',
          soldPrice,
          soldAt,
          description: payload.description ?? '',
          sellerNotes: payload.sellerNotes ?? '',
          inventoryDate: inventoryDate ?? null,
        });

        await plot.save({ session });
        await PlotPriceHistory.create(
          [
            {
              plotId: plot._id,
              eventType: 'SOLD',
              oldPrice: plot.demandPrice,
              salePrice: soldPrice,
              note: typeof payload.note === 'string' ? payload.note.trim() : '',
              changedAt: soldAt,
            },
          ],
          { session }
        );
        createdPlot = plot;
      });
    } finally {
      await session.endSession();
    }

    return Plot.findById(createdPlot._id).populate('projectId', 'name isActive');
  }

  const plot = new Plot({
    projectId: projectId ?? null,
    block: payload.block ?? null,
    sector: payload.sector ?? null,
    plotNumber,
    sizeMarla: sizeMarla ?? null,
    areaType: payload.areaType ?? null,
    demandPrice: demandPrice ?? null,
    categories: categories ?? [],
    roadWidth: roadWidth ?? null,
    status,
    description: payload.description ?? '',
    sellerNotes: payload.sellerNotes ?? '',
    inventoryDate: inventoryDate ?? null,
  });

  await plot.save();
  return Plot.findById(plot._id).populate('projectId', 'name isActive');
}

async function listPlots(query) {
  const filter = buildPlotFilter(query);
  const { page, limit, skip } = parsePagination(query, 10);
  const sort = parseSort(query);

  const [plots, total] = await Promise.all([
    Plot.find(filter)
      .populate('projectId', 'name isActive')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Plot.countDocuments(filter),
  ]);

  return {
    plots,
    pagination: {
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

async function getPlotById(id) {
  assertValidObjectId(id, 'plot ID');

  const plot = await Plot.findById(id).populate('projectId', 'name isActive').lean();
  if (!plot) {
    throw new ApiError(404, 'Plot not found');
  }
  return plot;
}

async function updatePlot(id, payload) {
  assertValidObjectId(id, 'plot ID');

  const session = await mongoose.startSession();
  let updatedPlotId;

  try {
    await session.withTransaction(async () => {
      const existingPlot = await Plot.findById(id).session(session);
      if (!existingPlot) {
        throw new ApiError(404, 'Plot not found');
      }

      if (payload.status !== undefined) {
        const requestedStatus = String(payload.status).trim();
        if (!Plot.PLOT_STATUSES.includes(requestedStatus)) {
          throw new ApiError(
            400,
            `Invalid status "${requestedStatus}". Allowed values: ${Plot.PLOT_STATUSES.join(', ')}`
          );
        }
        if (existingPlot.status === 'Sold' && requestedStatus !== 'Sold') {
          throw new ApiError(
            400,
            'A sold plot cannot be transitioned back to Available or another status'
          );
        }
      }

      if (payload.projectId !== undefined) {
        existingPlot.projectId = await resolveProjectId(payload.projectId, session);
      }
      if (payload.block !== undefined) existingPlot.block = payload.block;
      if (payload.sector !== undefined) existingPlot.sector = payload.sector;
      if (payload.plotNumber !== undefined) {
        const trimmed = String(payload.plotNumber).trim();
        if (!trimmed) {
          throw new ApiError(400, 'plotNumber cannot be empty');
        }
        existingPlot.plotNumber = trimmed;
      }
      if (payload.sizeMarla !== undefined) {
        existingPlot.sizeMarla = parseOptionalNonNegativeNumber(payload.sizeMarla, 'sizeMarla');
      }
      if (payload.areaType !== undefined) existingPlot.areaType = payload.areaType;
      if (payload.categories !== undefined) {
        existingPlot.categories = parseCategoriesInput(payload.categories);
      }
      if (payload.roadWidth !== undefined) {
        existingPlot.roadWidth = parseOptionalNonNegativeNumber(payload.roadWidth, 'roadWidth');
      }
      if (payload.description !== undefined) {
        existingPlot.description = payload.description === null ? '' : String(payload.description);
      }
      if (payload.sellerNotes !== undefined) {
        existingPlot.sellerNotes = payload.sellerNotes === null ? '' : String(payload.sellerNotes);
      }
      if (payload.inventoryDate !== undefined) {
        existingPlot.inventoryDate = parseOptionalDate(payload.inventoryDate, 'inventoryDate');
      }

      const hasDemandPriceUpdate = payload.demandPrice !== undefined;
      if (hasDemandPriceUpdate) {
        const oldDemandPrice = existingPlot.demandPrice;
        const newDemandPrice = parseOptionalNonNegativeNumber(payload.demandPrice, 'demandPrice');

        if (newDemandPrice !== oldDemandPrice) {
          existingPlot.demandPrice = newDemandPrice;
          await PlotPriceHistory.create(
            [
              {
                plotId: existingPlot._id,
                eventType: 'PRICE_UPDATED',
                oldPrice: oldDemandPrice,
                newPrice: newDemandPrice,
                note: typeof payload.priceNote === 'string'
                  ? payload.priceNote.trim()
                  : typeof payload.note === 'string'
                    ? payload.note.trim()
                    : '',
                changedAt: new Date(),
              },
            ],
            { session }
          );
        }
      }

      if (payload.status === 'Sold' && existingPlot.status !== 'Sold') {
        const soldPrice = parseOptionalNonNegativeNumber(payload.soldPrice, 'soldPrice');
        await applySaleTransition({
          plot: existingPlot,
          soldPrice,
          soldAt: payload.soldAt,
          note: payload.note || payload.priceNote || '',
          session,
        });
      } else {
        if (payload.status !== undefined) {
          existingPlot.status = String(payload.status).trim();
        }
        await existingPlot.save({ session });
      }

      updatedPlotId = existingPlot._id;
    });
  } finally {
    await session.endSession();
  }

  return Plot.findById(updatedPlotId).populate('projectId', 'name isActive').lean();
}

async function updatePlotStatus(id, payload) {
  assertValidObjectId(id, 'plot ID');

  if (!payload || payload.status === undefined) {
    throw new ApiError(400, 'status is required');
  }

  const nextStatus = String(payload.status).trim();
  if (!Plot.PLOT_STATUSES.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid status "${nextStatus}". Allowed values: ${Plot.PLOT_STATUSES.join(', ')}`
    );
  }

  const session = await mongoose.startSession();
  let updatedPlotId;

  try {
    await session.withTransaction(async () => {
      const plot = await Plot.findById(id).session(session);
      if (!plot) {
        throw new ApiError(404, 'Plot not found');
      }

      if (plot.status === 'Sold' && nextStatus !== 'Sold') {
        throw new ApiError(
          400,
          'A sold plot cannot be transitioned back to Available or another status'
        );
      }

      if (nextStatus === 'Sold') {
        const soldPrice = parseOptionalNonNegativeNumber(payload.soldPrice, 'soldPrice');
        await applySaleTransition({
          plot,
          soldPrice,
          soldAt: payload.soldAt,
          note: payload.note || '',
          session,
        });
      } else {
        plot.status = nextStatus;
        if (payload.sellerNotes !== undefined) {
          plot.sellerNotes = payload.sellerNotes === null ? '' : String(payload.sellerNotes);
        }
        await plot.save({ session });
      }

      updatedPlotId = plot._id;
    });
  } finally {
    await session.endSession();
  }

  return Plot.findById(updatedPlotId).populate('projectId', 'name isActive').lean();
}

async function getPlotHistory(id, query) {
  assertValidObjectId(id, 'plot ID');

  const plotExists = await Plot.exists({ _id: id });
  if (!plotExists) {
    throw new ApiError(404, 'Plot not found');
  }

  const { page, limit, skip } = parsePagination(query, 20);
  const filter = { plotId: new mongoose.Types.ObjectId(id) };

  const [history, total] = await Promise.all([
    PlotPriceHistory.find(filter)
      .sort({ changedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PlotPriceHistory.countDocuments(filter),
  ]);

  return {
    history,
    pagination: {
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

module.exports = {
  createPlot,
  listPlots,
  getPlotById,
  updatePlot,
  updatePlotStatus,
  getPlotHistory,
};
