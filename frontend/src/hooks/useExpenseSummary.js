import { useCallback, useEffect, useRef, useState } from 'react';
import { expenseService } from '../services/expenseService';

const EMPTY_PARAMS = {};

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Loads the aggregate expense summary used by the Office Expenses KPI cards.
 */
export function useExpenseSummary(params = EMPTY_PARAMS) {
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [summary, setSummary] = useState(null);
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
      const result = await expenseService.getSummary(
        paramsRef.current,
        controller.signal
      );
      if (controller.signal.aborted) return;

      setSummary(result);
      setError(null);
      hasLoadedRef.current = true;
    } catch (err) {
      if (isCanceled(err) || controller.signal.aborted) return;
      setError(err?.message || 'Failed to load expense summary.');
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

    const timer = setTimeout(() => {
      timerRef.current = null;
      executeFetch();
    }, 0);
    timerRef.current = timer;

    return () => {
      clearTimeout(timer);
      if (timerRef.current === timer) {
        timerRef.current = null;
      }
    };
  }, [executeFetch]);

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
    summary,
    loading,
    refreshing,
    isFetching: loading || refreshing,
    error,
    refresh,
  };
}
