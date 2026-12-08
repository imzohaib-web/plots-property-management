const express = require('express');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.get('/overview', dashboardController.getOverview);
router.get('/inventory', dashboardController.getInventoryAnalytics);
router.get('/expenses', dashboardController.getExpenseAnalytics);
router.get('/recent-activity', dashboardController.getRecentActivity);

module.exports = router;
