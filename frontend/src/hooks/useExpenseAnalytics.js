import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dashboardService } from '../services/dashboardService';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Loads expense analytics from GET /api/dashboard/expenses with optional
 * category and date-range filters. On failure the previous filtered result is
 * cleared so stale figures are never presented as current.
 */
export function useExpenseAnalytics(params = {}) {
  const paramsKey = useMemo(() => JSON.stringify(params), [params]);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const hasLoadedRef = useRef(false);

  const executeFetch = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const result = await dashboardService.getExpenses(
        paramsRef.current,
        controller.signal
      );
      if (controller.signal.aborted) return;

      setAnalytics(result);
      setError(null);
      hasLoadedRef.current = true;
    } catch (err) {
      if (isCanceled(err) || controller.signal.aborted) return;
      setAnalytics(null);
      setError(err?.message || 'Failed to load expense analytics.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    setError(null);
    if (hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    const delay = hasLoadedRef.current ? 150 : 0;
    const timer = setTimeout(() => {
      timerRef.current = null;
      executeFetch();
    }, delay);
    timerRef.current = timer;

    return () => {
      clearTimeout(timer);
      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [paramsKey, executeFetch]);

  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const refresh = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    executeFetch();
  }, [executeFetch]);

  return {
    analytics,
    loading,
    refreshing,
    isFetching: loading || refreshing,
    error,
    refresh,
  };
}
