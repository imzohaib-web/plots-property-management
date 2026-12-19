import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { expenseService } from '../services/expenseService';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Fetches server-side expense results and keeps the previous page visible while
 * a new filter/page request is in flight. Failed requests surface an error
 * instead of being presented as an empty ledger.
 */
export function useExpensesData(params) {
  const paramsKey = useMemo(() => JSON.stringify(params), [params]);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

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
      const result = await expenseService.getExpenses(
        paramsRef.current,
        controller.signal
      );
      if (controller.signal.aborted) return;

      setExpenses(result.expenses);
      setPagination(result.pagination);
      setError(null);
      setLastUpdated(new Date());
      hasLoadedRef.current = true;
    } catch (err) {
      if (isCanceled(err) || controller.signal.aborted) return;
      setError(err?.message || 'Failed to load office expenses.');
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

    // Debounce filter changes so numeric/date inputs do not flood the API.
    const delay = hasLoadedRef.current ? 200 : 0;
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
    expenses,
    pagination,
    loading,
    refreshing,
    isFetching: loading || refreshing,
    error,
    lastUpdated,
    refresh,
  };
}
