import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  Receipt,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Plot Inventory', to: '/plots', icon: MapPin },
  { label: 'Expenses', to: '/expenses', icon: Receipt },
];

function BrandMark() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="24"
        height="24"
        rx="6"
        fill="var(--pd-bg-canvas)"
        stroke="var(--pd-border-strong)"
        strokeWidth="1"
      />
      <path
        d="M6.5 19.5V8.5L13 5.5L19.5 8.5V19.5H6.5Z"
        stroke="var(--pd-accent-primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 13.5H19.5M13 5.5V19.5"
        stroke="var(--pd-accent-primary)"
        strokeWidth="1.25"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function Sidebar({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-[var(--pd-border)] bg-[var(--pd-bg-surface)] transition-transform duration-200 ease-out lg:static lg:visible lg:translate-x-0 ${
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        }`}
      >
        {/* Quiet Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[var(--pd-border)] px-4">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div className="leading-tight">
              <span className="block text-[13px] font-semibold tracking-tight text-[var(--pd-text-primary)]">
                Property Desk
              </span>
              <span className="block text-[10px] font-medium text-[var(--pd-text-muted)]">
                Seller Operations
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--pd-radius-md)] p-1.5 text-[var(--pd-text-muted)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--pd-text-muted)]">
            Workspace
          </p>
          {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `relative flex items-center gap-2.5 rounded-[var(--pd-radius-lg)] px-3 py-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  isActive
                    ? 'bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)] before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-0.5 before:rounded-full before:bg-[var(--pd-accent-primary)]'
                    : 'font-medium text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-canvas)] hover:text-[var(--pd-text-primary)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-[var(--pd-accent-primary)]'
                        : 'text-[var(--pd-text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
