import React from 'react';

export function DashboardPanel({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = '',
  variant = 'surface',
}) {
  const surfaceClass =
    variant === 'subtle'
      ? 'bg-[var(--pd-bg-subtle)]'
      : 'bg-[var(--pd-bg-surface)]';

  return (
    <section
      className={`rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] ${surfaceClass} ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-[var(--pd-border)] px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold tracking-tight text-[var(--pd-text-primary)]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--pd-text-muted)]">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
