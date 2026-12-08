const express = require('express');
const plotController = require('../controllers/plotController');

const router = express.Router();

router.post('/', plotController.createPlot);
router.get('/', plotController.getPlots);
router.get('/:id', plotController.getPlotById);
router.put('/:id', plotController.updatePlot);
router.patch('/:id/status', plotController.updatePlotStatus);
router.get('/:id/history', plotController.getPlotHistory);

module.exports = router;
