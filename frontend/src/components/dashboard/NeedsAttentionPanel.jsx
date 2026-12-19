import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatNumber } from '../../utils/formatters';

function AttentionRow({
  title,
  completedCount,
  totalCount,
  progressLabel,
  actionLabel,
  to,
}) {
  const pct =
    totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 0;

  return (
    <div className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-[var(--pd-text-primary)] tabular-nums">
            {title}
          </p>
          <span className="text-xs text-[var(--pd-text-muted)] tabular-nums">
            {progressLabel}
          </span>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--pd-bg-subtle)]"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={totalCount}
          aria-label={progressLabel}
        >
          <motion.div
            className="h-full rounded-full bg-[var(--pd-warning)]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      <Link
        to={to}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function NeedsAttentionPanel({ overview }) {
  if (!overview) {
    return null;
  }

  const totalPlots = overview.plotStatistics?.totalPlots ?? 0;
  const completeness = overview.inventoryCompleteness || {};
  const missingProject = completeness.plotsWithUnknownProject ?? 0;
  const missingPrice = completeness.plotsWithMissingPrice ?? 0;

  if (missingProject === 0 && missingPrice === 0) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-4 py-2.5 text-xs text-[var(--pd-text-secondary)]"
      >
        <CheckCircle2
          className="h-4 w-4 shrink-0 text-[var(--pd-accent-primary)]"
          aria-hidden="true"
        />
        <span className="font-medium text-[var(--pd-text-primary)]">
          Inventory complete
        </span>
        <span className="text-[var(--pd-text-muted)]">
          — all {formatNumber(totalPlots)} plots have a project and demand price.
        </span>
      </div>
    );
  }

  const assignedCount = Math.max(0, totalPlots - missingProject);
  const pricedCount = Math.max(0, totalPlots - missingPrice);

  return (
    <section
      aria-label="Needs attention"
      className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-warning-border)] bg-[var(--pd-bg-surface)]"
    >
      <div className="flex items-center gap-2 border-b border-[var(--pd-border)] px-5 py-3">
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-[var(--pd-warning)]"
          aria-hidden="true"
        />
        <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pd-text-primary)]">
          Needs attention
        </h2>
      </div>

      <div className="divide-y divide-[var(--pd-border)]">
        {missingProject > 0 && (
          <AttentionRow
            title={`${formatNumber(missingProject)} ${
              missingProject === 1 ? 'plot has' : 'plots have'
            } no project`}
            completedCount={assignedCount}
            totalCount={totalPlots}
            progressLabel={`${formatNumber(assignedCount)} of ${formatNumber(
              totalPlots
            )} assigned`}
            actionLabel="Assign projects"
            to="/plots?project=unassigned"
          />
        )}

        {missingPrice > 0 && (
          <AttentionRow
            title={`${formatNumber(missingPrice)} ${
              missingPrice === 1 ? 'plot has' : 'plots have'
            } no price`}
            completedCount={pricedCount}
            totalCount={totalPlots}
            progressLabel={`${formatNumber(pricedCount)} of ${formatNumber(
              totalPlots
            )} priced`}
            actionLabel="Set prices"
            to="/plots?maxPrice=0&sortBy=demandPrice&sortOrder=asc"
          />
        )}
      </div>
    </section>
  );
}
