import apiClient from './apiClient';

/**
 * Unwraps the backend's `{ success, message, data }` envelope safely.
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

export const plotService = {
  /**
   * Fetches a server-side paginated, filtered, and sorted plot inventory.
   * GET /api/plots
   *
   * @param {object} params
   * @param {AbortSignal} [signal]
   * @returns {Promise<{ plots: object[], pagination: object }>}
   */
  async getPlots(params = {}, signal) {
    const response = await apiClient.get('/plots', { params, signal });
    const payload = unwrapPayload(response);

    return {
      plots: Array.isArray(payload.data) ? payload.data : [],
      pagination: payload.pagination || {
        total: 0,
        page: 1,
        limit: params.limit || 10,
        totalPages: 0,
      },
    };
  },

  /**
   * Creates a plot using the backend Plot schema contract.
   * POST /api/plots
   *
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async createPlot(payload) {
    const response = await apiClient.post('/plots', payload);
    return unwrapPayload(response).data;
  },

  /**
   * Fetches one plot by its ObjectId with its populated project.
   * GET /api/plots/:id
   *
   * @param {string} id
   * @param {AbortSignal} [signal]
   * @returns {Promise<object>}
   */
  async getPlotById(id, signal) {
    const response = await apiClient.get(`/plots/${encodeURIComponent(id)}`, {
      signal,
    });
    return unwrapPayload(response).data;
  },

  /**
   * Updates a plot using the backend Plot update contract.
   * PUT /api/plots/:id
   *
   * @param {string} id
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async updatePlot(id, payload) {
    const response = await apiClient.put(`/plots/${encodeURIComponent(id)}`, payload);
    return unwrapPayload(response).data;
  },

  /**
   * Updates a plot status. Marking Sold requires soldPrice and optionally
   * soldAt/note; the backend records sale history and blocks reverting Sold.
   * PATCH /api/plots/:id/status
   *
   * @param {string} id
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async updatePlotStatus(id, payload) {
    const response = await apiClient.patch(
      `/plots/${encodeURIComponent(id)}/status`,
      payload
    );
    return unwrapPayload(response).data;
  },

  /**
   * Fetches paginated price change and sale history for a plot.
   * GET /api/plots/:id/history
   *
   * @param {string} id
   * @param {object} params
   * @param {AbortSignal} [signal]
   * @returns {Promise<{ history: object[], pagination: object }>}
   */
  async getPlotHistory(id, params = {}, signal) {
    const response = await apiClient.get(
      `/plots/${encodeURIComponent(id)}/history`,
      { params, signal }
    );
    const payload = unwrapPayload(response);

    return {
      history: Array.isArray(payload.data) ? payload.data : [],
      pagination: payload.pagination || {
        total: 0,
        page: params.page || 1,
        limit: params.limit || 20,
        totalPages: 0,
      },
    };
  },
};
