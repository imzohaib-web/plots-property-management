import apiClient from './apiClient';

/**
 * Unwraps the backend's `{ success, message, data }` envelope safely.
 *
 * @template T
 * @param {import('axios').AxiosResponse<{ success: boolean, data: T }>} response
 * @returns {T}
 */
function unwrapData(response) {
  const payload = response?.data;
  if (!payload || payload.success === false) {
    throw new Error(payload?.message || 'Unexpected API response format');
  }
  return payload.data;
}

export const dashboardService = {
  /**
   * Fetches summary plot and financial statistics.
   * GET /api/dashboard/overview
   */
  async getOverview(signal) {
    const response = await apiClient.get('/dashboard/overview', { signal });
    return unwrapData(response);
  },

  /**
   * Fetches plot inventory breakdowns by project, status, area type, and category.
   * GET /api/dashboard/inventory
   */
  async getInventory(signal) {
    const response = await apiClient.get('/dashboard/inventory', { signal });
    return unwrapData(response);
  },

  /**
   * Fetches expense analytics by category and month.
   * GET /api/dashboard/expenses
   */
  async getExpenses(params = {}, signal) {
    const response = await apiClient.get('/dashboard/expenses', {
      params,
      signal,
    });
    return unwrapData(response);
  },

  /**
   * Fetches recent plot, price history, and expense activities.
   * GET /api/dashboard/recent-activity
   */
  async getRecentActivity(limit = 10, signal) {
    const response = await apiClient.get('/dashboard/recent-activity', {
      params: { limit },
      signal,
    });
    return unwrapData(response);
  },
};
