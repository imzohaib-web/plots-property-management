import { useCallback, useEffect, useState } from 'react';
import { plotService } from '../services/plotService';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Loads paginated price/sale history for a plot. Requests are cancelled on
 * page/id changes or unmount, and errors surface separately from empty history.
 */
export function usePlotHistory(id, { page = 1, limit = 10, enabled = true } = {}) {
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const [loadedKey, setLoadedKey] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const requestKey = `${id || ''}:${page}:${limit}:${refreshKey}`;

  useEffect(() => {
    if (!enabled || !id) {
      setLoading(false);
      setError(null);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setHistory([]);
    setPagination(null);

    plotService
      .getPlotHistory(id, { page, limit }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setHistory(result.history);
        setPagination(result.pagination);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (isCanceled(err) || controller.signal.aborted) return;
        setError(err);
        setLoadedKey(requestKey);
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [id, page, limit, enabled, refreshKey, requestKey]);

  const waitingForCurrentRequest =
    Boolean(enabled && id) && loadedKey !== requestKey;

  return {
    history,
    pagination,
    loading: loading || waitingForCurrentRequest,
    error,
    refresh,
  };
}
