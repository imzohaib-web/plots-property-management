import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Normalizes Axios errors into consistent Error instances with user-facing messages.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      const canceled = new Error('Request canceled');
      canceled.name = 'CanceledError';
      canceled.isCanceled = true;
      return Promise.reject(canceled);
    }

    const normalized = new Error(extractErrorMessage(error));
    normalized.status = error.response?.status ?? null;
    normalized.details = error.response?.data?.errors ?? null;
    normalized.isNetworkError = !error.response;
    return Promise.reject(normalized);
  }
);

function extractErrorMessage(error) {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }
  if (!error.response) {
    return 'Unable to reach the server. Verify the backend API is running.';
  }
  return `Request failed with status ${error.response.status}`;
}

export default apiClient;
