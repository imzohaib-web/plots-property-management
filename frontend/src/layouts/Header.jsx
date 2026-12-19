import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Menu } from 'lucide-react';

export function Header({ title, breadcrumb, onOpenMenu }) {
  const breadcrumbSegments = Array.isArray(breadcrumb)
    ? breadcrumb
    : breadcrumb
      ? [{ label: breadcrumb }]
      : [];

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] p-1.5 text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          {breadcrumbSegments.length > 0 && (
            <div className="flex items-center gap-1 text-[11px] text-[var(--pd-text-muted)]">
              <span className="shrink-0">Property Desk</span>
              {breadcrumbSegments.map((segment, index) => {
                const isObject = segment && typeof segment === 'object';
                const label = isObject ? segment.label : segment;
                const to = isObject ? segment.to : null;
                return (
                  <React.Fragment key={`${label}-${index}`}>
                    <ChevronRight
                      className="h-3 w-3 shrink-0 text-[var(--pd-text-muted)]"
                      aria-hidden="true"
                    />
                    {to ? (
                      <Link
                        to={to}
                        className="shrink-0 rounded-[var(--pd-radius-sm)] text-[var(--pd-text-muted)] transition hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-1"
                      >
                        {label}
                      </Link>
                    ) : (
                      <span className="truncate text-[var(--pd-text-secondary)]">
                        {label}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
          <h1 className="truncate text-base font-semibold tracking-tight text-[var(--pd-text-primary)]">
            {title}
          </h1>
        </div>
      </div>
    </header>
  );
}
