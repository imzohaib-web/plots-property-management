const plotService = require('../services/plotService');

async function createPlot(req, res) {
  const plot = await plotService.createPlot(req.body || {});
  res.status(201).json({
    success: true,
    message: 'Plot created successfully',
    data: plot,
  });
}

async function getPlots(req, res) {
  const { plots, pagination } = await plotService.listPlots(req.query);
  res.status(200).json({
    success: true,
    message: 'Plots retrieved successfully',
    data: plots,
    pagination,
  });
}

async function getPlotById(req, res) {
  const plot = await plotService.getPlotById(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Plot retrieved successfully',
    data: plot,
  });
}

async function updatePlot(req, res) {
  const plot = await plotService.updatePlot(req.params.id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Plot updated successfully',
    data: plot,
  });
}

async function updatePlotStatus(req, res) {
  const plot = await plotService.updatePlotStatus(req.params.id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Plot status updated successfully',
    data: plot,
  });
}

async function getPlotHistory(req, res) {
  const { history, pagination } = await plotService.getPlotHistory(req.params.id, req.query);
  res.status(200).json({
    success: true,
    message: 'Plot price history retrieved successfully',
    data: history,
    pagination,
  });
}

module.exports = {
  createPlot,
  getPlots,
  getPlotById,
  updatePlot,
  updatePlotStatus,
  getPlotHistory,
};
