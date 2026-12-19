import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ChevronDown, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import {
  formatDate,
  formatNumber,
  formatPKRCompact,
  formatRelativeTime,
} from '../../utils/formatters';

const EVENT_TYPE_META = {
  PLOT_ADDED: {
    marker: '+',
    label: 'Added',
    singular: 'plot added',
    plural: 'plots added',
    color: 'var(--pd-accent-primary)',
    tintBg: 'var(--pd-accent-primary-tint)',
  },
  PRICE_UPDATED: {
    marker: 'Δ',
    label: 'Price change',
    singular: 'price change',
    plural: 'price changes',
    color: 'var(--pd-warning)',
    tintBg: 'var(--pd-warning-bg)',
  },
  PLOT_SOLD: {
    marker: '✓',
    label: 'Sold',
    singular: 'plot sold',
    plural: 'plots sold',
    color: 'var(--pd-text-primary)',
    tintBg: 'var(--pd-bg-subtle)',
  },
  EXPENSE_RECORDED: {
    marker: '−',
    label: 'Expense',
    singular: 'expense',
    plural: 'expenses',
    color: 'var(--pd-negative)',
    tintBg: 'var(--pd-negative-bg)',
  },
};

const DEFAULT_EVENT_META = {
  marker: '·',
  label: 'Activity',
  singular: 'update',
  plural: 'updates',
  color: 'var(--pd-text-muted)',
  tintBg: 'var(--pd-bg-subtle)',
};

function getDayKey(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'unknown';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDayShort(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function buildBreakdown(items, type) {
  const counts = new Map();
  items.forEach((item) => {
    const meta = item.metadata || {};
    const label =
      type === 'EXPENSE_RECORDED'
        ? meta.category || 'Expense'
        : meta.projectName || 'Unspecified';
    counts.set(label, (counts.get(label) || 0) + 1);
  });

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => `${name} (${formatNumber(count)})`)
    .join(', ');
}

function formatGroupHeadline(group) {
  const meta = EVENT_TYPE_META[group.type] || DEFAULT_EVENT_META;
  const count = group.items.length;
  const countText = `${formatNumber(count)} ${
    count === 1 ? meta.singular : meta.plural
  }`;
  const breakdown = buildBreakdown(group.items, group.type);
  return `${group.dayLabel}: ${countText}${breakdown ? `, ${breakdown}` : ''}`;
}

function formatActivityDetail(activity) {
  const meta = activity.metadata || {};
  if (activity.type === 'PLOT_ADDED') {
    const location = [
      meta.projectName,
      meta.block && `Block ${meta.block}`,
      meta.sector && `Sector ${meta.sector}`,
    ]
      .filter(Boolean)
      .join(' · ');
    const price =
      meta.demandPrice != null
        ? `Demand: ${formatPKRCompact(meta.demandPrice)}`
        : 'Price not set';
    return [location, price].filter(Boolean).join(' · ');
  }
  if (activity.type === 'PLOT_SOLD') {
    return `${meta.projectName || 'Unspecified'} · Sold for ${formatPKRCompact(
      meta.salePrice
    )}`;
  }
  if (activity.type === 'PRICE_UPDATED') {
    return `${meta.projectName || 'Unspecified'} · ${formatPKRCompact(
      meta.oldPrice
    )} → ${formatPKRCompact(meta.newPrice)}`;
  }
  if (activity.type === 'EXPENSE_RECORDED') {
    return `${meta.category || 'Expense'} · ${formatPKRCompact(meta.amount)}${
      meta.paymentMethod ? ` · ${meta.paymentMethod}` : ''
    }`;
  }
  return '';
}

export function RecentActivityFeed({
  activities = [],
  loading,
  error,
  onRetry,
}) {
  const [expandedGroups, setExpandedGroups] = useState({});

  const groups = useMemo(() => {
    const map = new Map();
    activities.forEach((item) => {
      const dayKey = getDayKey(item.timestamp);
      const groupKey = `${dayKey}::${item.type}`;
      if (!map.has(groupKey)) {
        map.set(groupKey, {
          key: groupKey,
          type: item.type,
          dayLabel: formatDayShort(item.timestamp),
          latestTimestamp: item.timestamp,
          items: [],
        });
      }
      map.get(groupKey).items.push(item);
    });

    return Array.from(map.values()).slice(0, 5);
  }, [activities]);

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <DashboardPanel
      title="Recent Activity"
      subtitle="Latest 5 grouped events by day and type"
      bodyClassName="p-0"
      action={
        <Link
          to="/plots"
          className="rounded-[var(--pd-radius-sm)] text-xs font-medium text-[var(--pd-accent-primary)] transition hover:text-[var(--pd-accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
        >
          View all
        </Link>
      }
    >
      {loading && activities.length === 0 ? (
        <div
          className="space-y-3 p-5"
          aria-busy="true"
          aria-label="Loading recent activity"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5 py-1">
              <div className="h-3.5 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
              <div className="h-3 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
            </div>
          ))}
        </div>
      ) : error && activities.length === 0 ? (
        <SectionError
          title="Could not load recent activity"
          message={error}
          onRetry={onRetry}
          className="m-5"
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Plot changes and recorded expenses will appear here."
          className="px-5 py-12"
        />
      ) : (
        <ul className="divide-y divide-[var(--pd-border)]">
          {groups.map((group) => {
            const config = EVENT_TYPE_META[group.type] || DEFAULT_EVENT_META;
            const isExpanded = Boolean(expandedGroups[group.key]);
            const headline = formatGroupHeadline(group);

            return (
              <li key={group.key}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--pd-bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--pd-focus-ring)]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-[var(--pd-radius-sm)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        color: config.color,
                        backgroundColor: config.tintBg,
                      }}
                    >
                      <span className="font-mono text-[11px]" aria-hidden="true">
                        {config.marker}
                      </span>
                      <span>{config.label}</span>
                    </span>

                    <span className="min-w-0 flex-1 text-xs font-medium text-[var(--pd-text-primary)] tabular-nums">
                      {headline}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-[11px] text-[var(--pd-text-muted)] tabular-nums">
                    <time
                      dateTime={group.latestTimestamp}
                      title={formatDate(group.latestTimestamp)}
                    >
                      {formatRelativeTime(group.latestTimestamp)}
                    </time>
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <motion.ul
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="divide-y divide-[var(--pd-border)] border-t border-[var(--pd-border)] bg-[var(--pd-bg-canvas)]/60 pl-10 pr-5"
                  >
                    {group.items.map((item) => {
                      const detail = formatActivityDetail(item);
                      const isPlotEvent =
                        item.type !== 'EXPENSE_RECORDED' && item.entityId;

                      return (
                        <li
                          key={`${item.type}-${item.entityId}-${item.timestamp}`}
                          className="flex items-baseline justify-between gap-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            {isPlotEvent ? (
                              <Link
                                to={`/plots/${item.entityId}`}
                                className="font-medium text-[var(--pd-text-primary)] underline-offset-2 hover:text-[var(--pd-accent-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] rounded-[var(--pd-radius-sm)]"
                              >
                                {item.summary}
                              </Link>
                            ) : (
                              <p className="font-medium text-[var(--pd-text-primary)]">
                                {item.summary}
                              </p>
                            )}
                            {detail && (
                              <p className="mt-0.5 text-[11px] text-[var(--pd-text-muted)] tabular-nums">
                                {detail}
                              </p>
                            )}
                          </div>

                          <time
                            dateTime={item.timestamp}
                            title={formatDate(item.timestamp)}
                            className="shrink-0 text-[11px] text-[var(--pd-text-muted)] tabular-nums"
                          >
                            {formatRelativeTime(item.timestamp)}
                          </time>
                        </li>
                      );
                    })}
                  </motion.ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </DashboardPanel>
  );
}
