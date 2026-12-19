import { useCallback, useEffect, useRef, useState } from 'react';
import { plotService } from '../services/plotService';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

/**
 * Loads one plot by ObjectId. Keeps the current plot visible during a refresh
 * and exposes the normalized error with its HTTP status for 400/404 states.
 */
export function usePlotDetails(id) {
  const [plot, setPlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const loadedIdRef = useRef(null);
  const abortRef = useRef(null);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  const applyPlot = useCallback((updatedPlot) => {
    if (!updatedPlot) return;
    if (updatedPlot._id) {
      loadedIdRef.current = String(updatedPlot._id);
    }
    setPlot(updatedPlot);
    setError(null);
  }, []);

  useEffect(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    if (!id) {
      loadedIdRef.current = null;
      setPlot(null);
      setLoading(false);
      setRefreshing(false);
      setError(new Error('Plot ID is missing'));
      return undefined;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const isSameLoadedPlot = loadedIdRef.current === id;

    if (isSameLoadedPlot) {
      setRefreshing(true);
      setError(null);
    } else {
      loadedIdRef.current = null;
      setPlot(null);
      setLoading(true);
      setRefreshing(false);
      setError(null);
    }

    plotService
      .getPlotById(id, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        loadedIdRef.current = id;
        setPlot(data);
        setError(null);
      })
      .catch((err) => {
        if (isCanceled(err) || controller.signal.aborted) return;
        setError(err);
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setRefreshing(false);
      });

    return () => {
      controller.abort();
    };
  }, [id, refreshKey]);

  return {
    plot,
    loading,
    refreshing,
    error,
    refresh,
    applyPlot,
  };
}
