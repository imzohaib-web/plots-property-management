const dashboardService = require('../services/dashboardService');

async function getOverview(req, res) {
  const overview = await dashboardService.getOverview();
  res.status(200).json({
    success: true,
    message: 'Dashboard overview retrieved successfully',
    data: overview,
  });
  
}

async function getInventoryAnalytics(req, res) {
  const inventory = await dashboardService.getInventoryAnalytics();
  res.status(200).json({
    success: true,
    message: 'Dashboard inventory analytics retrieved successfully',
    data: inventory,
  });
}

async function getExpenseAnalytics(req, res) {
  const expenses = await dashboardService.getExpenseAnalytics(req.query);
  res.status(200).json({
    success: true,
    message: 'Dashboard expense analytics retrieved successfully',
    data: expenses,
  });
}

async function getRecentActivity(req, res) {
  const activity = await dashboardService.getRecentActivity(req.query);
  res.status(200).json({
    success: true,
    message: 'Dashboard recent activity retrieved successfully',
    data: activity,
  });
}

module.exports = {
  getOverview,
  getInventoryAnalytics,
  getExpenseAnalytics,
  getRecentActivity,
};
