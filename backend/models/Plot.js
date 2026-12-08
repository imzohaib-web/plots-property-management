const mongoose = require('mongoose');

const AREA_TYPES = ['Possession Area', 'Cutting Area', 'Non Cutting Area'];
const PLOT_STATUSES = ['Available', 'Reserved', 'Sold', 'Unavailable'];

/**
 * Normalizes optional string fields so missing or blank values consistently
 * become null for reliable compound indexing and querying.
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

const plotSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      set: (value) => (value === undefined || value === '' ? null : value),
    },
    block: {
      type: String,
      default: null,
      set: normalizeOptionalString,
    },
    sector: {
      type: String,
      default: null,
      set: normalizeOptionalString,
    },
    plotNumber: {
      type: String,
      required: [true, 'Plot number is required'],
      trim: true,
    },
    sizeMarla: {
      type: Number,
      min: [0, 'Plot size in Marla cannot be negative'],
      default: null,
    },
    areaType: {
      type: String,
      enum: {
        values: [...AREA_TYPES, null],
        message: '{VALUE} is not a valid areaType',
      },
      default: null,
      set: normalizeOptionalString,
    },
    demandPrice: {
      type: Number,
      min: [0, 'Demand price cannot be negative'],
      default: null,
    },
    categories: {
      type: [String],
      default: [],
      set: (values) =>
        Array.isArray(values)
          ? values.map((item) => String(item).trim()).filter(Boolean)
          : [],
    },
    roadWidth: {
      type: Number,
      min: [0, 'Road width cannot be negative'],
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: PLOT_STATUSES,
        message: '{VALUE} is not a valid plot status',
      },
      default: 'Available',
    },
    soldPrice: {
      type: Number,
      min: [0, 'Sold price cannot be negative'],
      default: null,
    },
    soldAt: {
      type: Date,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    sellerNotes: {
      type: String,
      trim: true,
      default: '',
    },
    inventoryDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

plotSchema.index({ projectId: 1 });
plotSchema.index({ block: 1 });
plotSchema.index({ sector: 1 });
plotSchema.index({ plotNumber: 1 });
plotSchema.index({ status: 1 });
plotSchema.index({ sizeMarla: 1 });
plotSchema.index({ demandPrice: 1 });
plotSchema.index({ categories: 1 });
plotSchema.index({ roadWidth: 1 });
plotSchema.index(
  { projectId: 1, block: 1, sector: 1, plotNumber: 1 },
  { unique: true, name: 'unique_plot_identity' }
);

const Plot = mongoose.model('Plot', plotSchema);
Plot.AREA_TYPES = AREA_TYPES;
Plot.PLOT_STATUSES = PLOT_STATUSES;

module.exports = Plot;
