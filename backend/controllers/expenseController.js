const expenseService = require('../services/expenseService');

async function createExpense(req, res) {
  const expense = await expenseService.createExpense(req.body || {});
  res.status(201).json({
    success: true,
    message: 'Expense created successfully',
    data: expense,
  });
}

async function getExpenses(req, res) {
  const { expenses, pagination } = await expenseService.listExpenses(req.query);
  res.status(200).json({
    success: true,
    message: 'Expenses retrieved successfully',
    data: expenses,
    pagination,
  });
}

async function getExpenseSummary(req, res) {
  const summary = await expenseService.getExpenseSummary(req.query);
  res.status(200).json({
    success: true,
    message: 'Expense summary retrieved successfully',
    data: summary,
  });
}

async function getExpenseById(req, res) {
  const expense = await expenseService.getExpenseById(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Expense retrieved successfully',
    data: expense,
  });
}

async function updateExpense(req, res) {
  const expense = await expenseService.updateExpense(req.params.id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Expense updated successfully',
    data: expense,
  });
}

async function deleteExpense(req, res) {
  const deleted = await expenseService.deleteExpense(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
    data: deleted,
  });
}

module.exports = {
  createExpense,
  getExpenses,
  getExpenseSummary,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
