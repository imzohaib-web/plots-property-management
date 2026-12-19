import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const ROUTE_META = {
  '/': {
    title: 'Seller Dashboard',
    breadcrumb: 'Dashboard',
  },
  '/plots': {
    title: 'Plot Inventory',
    breadcrumb: 'Plot Inventory',
  },
  '/plots/:id': {
    title: 'Plot Details',
    breadcrumb: [
      { label: 'Plot Inventory', to: '/plots' },
      { label: 'Plot Details' },
    ],
  },
  '/expenses': {
    title: 'Office Expenses',
    breadcrumb: 'Office Expenses',
  },
};

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [headerTitleOverride, setHeaderTitleOverride] = useState(null);
  const location = useLocation();
  const isPlotDetailsRoute = location.pathname.startsWith('/plots/');
  const meta = isPlotDetailsRoute
    ? ROUTE_META['/plots/:id']
    : ROUTE_META[location.pathname] || {
        title: 'Property Desk',
        breadcrumb: 'Overview',
      };

  useEffect(() => {
    setHeaderTitleOverride(null);
  }, [location.pathname]);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  const title =
    isPlotDetailsRoute && headerTitleOverride
      ? headerTitleOverride
      : meta.title;

  return (
    <div className="flex min-h-screen bg-[var(--pd-bg-canvas)] text-[var(--pd-text-primary)]">
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          breadcrumb={meta.breadcrumb}
          onOpenMenu={openSidebar}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ setHeaderTitle: setHeaderTitleOverride }} />
          </div>
        </main>
      </div>
    </div>
  );
}
