import { useCallback, useEffect, useRef, useState } from 'react';
import { dashboardService } from '../services/dashboardService';

const INITIAL_STATE = {
  overview: null,
  inventory: null,
  expenses: null,
  recentActivity: null,
};

const SECTION_LABELS = {
  overview: 'overview',
  inventory: 'inventory',
  expenses: 'expenses',
  recentActivity: 'recent activity',
};

const INITIAL_ERRORS = {
  overview: null,
  inventory: null,
  expenses: null,
  recentActivity: null,
};

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Loads all dashboard analytics endpoints in parallel and manages
 * loading, partial/full error states, and manual refresh.
 *
 * Each endpoint is tracked independently so one failed request does not
 * hide data that other endpoints loaded successfully.
 */
export function useDashboardData() {
  const [data, setData] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [sectionErrors, setSectionErrors] = useState(INITIAL_ERRORS);
  const [lastUpdated, setLastUpdated] = useState(null);
  const abortControllerRef = useRef(null);

  const fetchDashboard = useCallback(async ({ isRefresh = false } = {}) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const results = await Promise.allSettled([
        dashboardService.getOverview(controller.signal),
        dashboardService.getInventory(controller.signal),
        dashboardService.getExpenses({}, controller.signal),
        dashboardService.getRecentActivity(10, controller.signal),
      ]);

      if (controller.signal.aborted) {
        return;
      }

      const keys = ['overview', 'inventory', 'expenses', 'recentActivity'];
      const fulfilled = {};
      const nextErrors = {};

      results.forEach((result, index) => {
        const key = keys[index];
        if (result.status === 'fulfilled') {
          fulfilled[key] = result.value;
          nextErrors[key] = null;
        } else if (isCanceled(result.reason)) {
          nextErrors[key] = null;
        } else {
          nextErrors[key] = result.reason?.message || 'Failed to load this section.';
        }
      });

      const failedKeys = Object.keys(nextErrors).filter((key) => nextErrors[key]);

      setData((current) => ({ ...current, ...fulfilled }));
      setSectionErrors(nextErrors);

      if (failedKeys.length === 0) {
        setError(null);
      } else {
        const failedLabels = failedKeys.map((key) => SECTION_LABELS[key]);
        const firstMessage = nextErrors[failedKeys[0]];

        setError(
          failedKeys.length === 4
            ? firstMessage
            : `Could not load ${failedLabels.join(', ')}. ${firstMessage}`
        );
      }

      if (Object.keys(fulfilled).length > 0) {
        setLastUpdated(new Date());
      }
    } catch (err) {
      if (isCanceled(err) || controller.signal.aborted) {
        return;
      }
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchDashboard({ isRefresh: false });

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchDashboard]);

  const refresh = useCallback(() => {
    fetchDashboard({ isRefresh: true });
  }, [fetchDashboard]);

  return {
    ...data,
    loading,
    refreshing,
    error,
    sectionErrors,
    lastUpdated,
    refresh,
  };
}
