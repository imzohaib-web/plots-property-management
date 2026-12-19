import apiClient from './apiClient';

/**
 * Unwraps the backend's `{ success, message, data, pagination? }` envelope.
 *
 * @param {import('axios').AxiosResponse} response
 * @returns {object}
 */
function unwrapPayload(response) {
  const payload = response?.data;
  if (!payload || payload.success === false) {
    throw new Error(payload?.message || 'Unexpected API response format');
  }
  return payload;
}

export const expenseService = {
  /**
   * Fetches server-side paginated, filtered, and sorted expense records.
   * GET /api/expenses
   *
   * @param {object} params
   * @param {AbortSignal} [signal]
   * @returns {Promise<{ expenses: object[], pagination: object }>}
   */
  async getExpenses(params = {}, signal) {
    const response = await apiClient.get('/expenses', { params, signal });
    const payload = unwrapPayload(response);

    return {
      expenses: Array.isArray(payload.data) ? payload.data : [],
      pagination: payload.pagination || {
        total: 0,
        page: 1,
        limit: params.limit || 10,
        totalPages: 0,
      },
    };
  },

  /**
   * Fetches a single expense record with all fields and timestamps.
   * GET /api/expenses/:id
   *
   * @param {string} id
   * @param {AbortSignal} [signal]
   * @returns {Promise<object>}
   */
  async getExpense(id, signal) {
    const response = await apiClient.get(`/expenses/${encodeURIComponent(id)}`, {
      signal,
    });
    return unwrapPayload(response).data;
  },

  /**
   * Fetches aggregate expense totals, category breakdown, and monthly summary.
   * GET /api/expenses/summary
   *
   * @param {object} params
   * @param {AbortSignal} [signal]
   * @returns {Promise<object>}
   */
  async getSummary(params = {}, signal) {
    const response = await apiClient.get('/expenses/summary', { params, signal });
    return unwrapPayload(response).data;
  },

  /**
   * Creates a new expense record.
   * POST /api/expenses
   *
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async createExpense(payload) {
    const response = await apiClient.post('/expenses', payload);
    return unwrapPayload(response).data;
  },

  /**
   * Updates an existing expense record.
   * PUT /api/expenses/:id
   *
   * @param {string} id
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async updateExpense(id, payload) {
    const response = await apiClient.put(`/expenses/${encodeURIComponent(id)}`, payload);
    return unwrapPayload(response).data;
  },

  /**
   * Permanently deletes an expense record.
   * DELETE /api/expenses/:id
   *
   * @param {string} id
   * @returns {Promise<object>}
   */
  async deleteExpense(id) {
    const response = await apiClient.delete(`/expenses/${encodeURIComponent(id)}`);
    return unwrapPayload(response).data;
  },
};
