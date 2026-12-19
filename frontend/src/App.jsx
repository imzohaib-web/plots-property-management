import React, { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppLayout } from './layouts/AppLayout';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  }))
);
const PlotsPage = lazy(() =>
  import('./pages/PlotsPage').then((module) => ({
    default: module.PlotsPage,
  }))
);
const PlotDetailsPage = lazy(() =>
  import('./pages/PlotDetailsPage').then((module) => ({
    default: module.PlotDetailsPage,
  }))
);
const ExpensesPage = lazy(() =>
  import('./pages/ExpensesPage').then((module) => ({
    default: module.ExpensesPage,
  }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500"
    >
      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
      <span className="text-xs font-medium">Loading...</span>
    </div>
  );
}

function withSuspense(element) {
  return <Suspense fallback={<RouteLoadingFallback />}>{element}</Suspense>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={withSuspense(<DashboardPage />)} />
        <Route path="/plots" element={withSuspense(<PlotsPage />)} />
        <Route path="/plots/:id" element={withSuspense(<PlotDetailsPage />)} />
        <Route path="/expenses" element={withSuspense(<ExpensesPage />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
