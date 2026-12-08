const mongoose = require('mongoose');

const PRICE_EVENT_TYPES = ['PRICE_UPDATED', 'SOLD'];

const plotPriceHistorySchema = new mongoose.Schema(
  {
    plotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plot',
      required: [true, 'plotId is required'],
    },
    eventType: {
      type: String,
      required: [true, 'eventType is required'],
      enum: {
        values: PRICE_EVENT_TYPES,
        message: '{VALUE} is not a valid price history eventType',
      },
    },
    oldPrice: {
      type: Number,
      min: [0, 'oldPrice cannot be negative'],
      default: null,
    },
    newPrice: {
      type: Number,
      min: [0, 'newPrice cannot be negative'],
      default: null,
    },
    salePrice: {
      type: Number,
      min: [0, 'salePrice cannot be negative'],
      default: null,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

plotPriceHistorySchema.index({ plotId: 1, changedAt: -1 });

const PlotPriceHistory = mongoose.model('PlotPriceHistory', plotPriceHistorySchema);
PlotPriceHistory.PRICE_EVENT_TYPES = PRICE_EVENT_TYPES;

module.exports = PlotPriceHistory;
