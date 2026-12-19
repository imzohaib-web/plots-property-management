import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Menu, Search } from 'lucide-react';

export function Header({ title, breadcrumb, onOpenMenu }) {
  const formattedToday = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const breadcrumbSegments = Array.isArray(breadcrumb)
    ? breadcrumb
    : breadcrumb
      ? [{ label: breadcrumb }]
      : [];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          {breadcrumbSegments.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <span className="shrink-0">Property Desk</span>
              {breadcrumbSegments.map((segment, index) => {
                const isObject = segment && typeof segment === 'object';
                const label = isObject ? segment.label : segment;
                const to = isObject ? segment.to : null;
                return (
                  <React.Fragment key={`${label}-${index}`}>
                    <ChevronRight
                      className="h-3 w-3 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {to ? (
                      <Link
                        to={to}
                        className="shrink-0 rounded text-slate-500 transition hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                      >
                        {label}
                      </Link>
                    ) : (
                      <span className="truncate text-slate-600">{label}</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Global search placeholder */}
        <div
          className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-400 md:flex md:w-56 lg:w-64"
          title="Global search coming in a future phase"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="flex-1 truncate">Search plots, expenses...</span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400">
            Ctrl K
          </kbd>
        </div>

        {/* Current date */}
        <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
          <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>{formattedToday}</span>
        </div>
      </div>
    </header>
  );
}
