import { useCallback, useEffect, useRef, useState } from 'react';
import { dashboardService } from '../services/dashboardService';

function isCanceled(error) {
  return (
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.isCanceled === true
  );
}

function extractProjects(inventory) {
  const seen = new Set();

  return (inventory?.byProject || [])
    .filter((entry) => entry?.projectId)
    .map((entry) => ({
      id: String(entry.projectId),
      name: entry.projectName || 'Unspecified',
    }))
    .filter((project) => {
      if (seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function extractCategories(inventory) {
  return Array.from(
    new Set(
      (inventory?.byCategory || [])
        .map((entry) => entry?.category)
        .filter((category) => typeof category === 'string' && category.trim() !== '')
    )
  ).sort((a, b) => a.localeCompare(b));
}

function extractProjectCounts(inventory) {
  const counts = {};
  let unspecifiedCount = 0;

  (inventory?.byProject || []).forEach((entry) => {
    if (entry?.projectId) {
      counts[String(entry.projectId)] = entry.count ?? 0;
    } else {
      unspecifiedCount += entry?.count ?? 0;
    }
  });

  return { byId: counts, unspecified: unspecifiedCount };
}

/**
 * Loads portfolio totals plus real project/category options. The backend does
 * not expose a project-list endpoint, so the existing dashboard inventory
 * aggregation is reused rather than hardcoding project names or ObjectIds.
 */
export function usePlotReferenceData() {
  const [totalPlots, setTotalPlots] = useState(null);
  const [availablePlots, setAvailablePlots] = useState(null);
  const [soldPlots, setSoldPlots] = useState(null);
  const [reservedPlots, setReservedPlots] = useState(null);
  const [projectCounts, setProjectCounts] = useState({ byId: {}, unspecified: 0 });
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const refresh = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    const [overviewResult, inventoryResult] = await Promise.allSettled([
      dashboardService.getOverview(controller.signal),
      dashboardService.getInventory(controller.signal),
    ]);

    if (controller.signal.aborted) return;

    const errors = [];

    if (overviewResult.status === 'fulfilled') {
      const stats = overviewResult.value?.plotStatistics || {};
      setTotalPlots(stats.totalPlots ?? 0);
      setAvailablePlots(stats.availablePlots ?? 0);
      setSoldPlots(stats.soldPlots ?? 0);
      setReservedPlots(stats.reservedPlots ?? 0);
    } else if (!isCanceled(overviewResult.reason)) {
      errors.push(
        overviewResult.reason?.message || 'Could not load inventory totals.'
      );
    }

    if (inventoryResult.status === 'fulfilled') {
      setProjects(extractProjects(inventoryResult.value));
      setProjectCounts(extractProjectCounts(inventoryResult.value));
      setCategories(extractCategories(inventoryResult.value));
    } else if (!isCanceled(inventoryResult.reason)) {
      errors.push(
        inventoryResult.reason?.message || 'Could not load filter options.'
      );
    }

    setError(errors.length > 0 ? errors.join(' ') : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();

    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [refresh]);

  return {
    totalPlots,
    availablePlots,
    soldPlots,
    reservedPlots,
    projectCounts,
    projects,
    categories,
    loading,
    error,
    refresh,
  };
}
