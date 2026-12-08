const express = require('express');
const expenseController = require('../controllers/expenseController');

const router = express.Router();

// Register /summary before /:id so "summary" is not treated as an ObjectId param
router.get('/summary', expenseController.getExpenseSummary);

router.post('/', expenseController.createExpense);
router.get('/', expenseController.getExpenses);
router.get('/:id', expenseController.getExpenseById);
router.put('/:id', expenseController.updateExpense);
router.delete('/:id', expenseController.deleteExpense);

module.exports = router;
