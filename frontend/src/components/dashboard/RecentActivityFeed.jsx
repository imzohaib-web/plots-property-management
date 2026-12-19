import React from 'react';
import {
  Activity,
  BadgeCheck,
  Edit3,
  PlusCircle,
  Receipt,
} from 'lucide-react';
import { Card } from '../common/Card';
import { EmptyState } from '../common/EmptyState';
import { SectionError } from '../common/SectionError';
import {
  formatDate,
  formatPKRCompact,
  formatRelativeTime,
} from '../../utils/formatters';

const ACTIVITY_META = {
  PLOT_ADDED: {
    label: 'Plot Added',
    icon: PlusCircle,
    badgeClass: 'bg-indigo-50 text-indigo-600',
  },
  PLOT_SOLD: {
    label: 'Plot Sold',
    icon: BadgeCheck,
    badgeClass: 'bg-emerald-50 text-emerald-600',
  },
  PRICE_UPDATED: {
    label: 'Price Updated',
    icon: Edit3,
    badgeClass: 'bg-amber-50 text-amber-600',
  },
  EXPENSE_RECORDED: {
    label: 'Expense',
    icon: Receipt,
    badgeClass: 'bg-rose-50 text-rose-600',
  },
};

function formatActivityDetail(activity) {
  const meta = activity.metadata || {};
  if (activity.type === 'PLOT_ADDED') {
    const location = [meta.projectName, meta.block && `Block ${meta.block}`, meta.sector && `Sector ${meta.sector}`]
      .filter(Boolean)
      .join(' · ');
    const price = meta.demandPrice != null ? `Demand: ${formatPKRCompact(meta.demandPrice)}` : 'Price not set';
    return `${location} · ${price}`;
  }
  if (activity.type === 'PLOT_SOLD') {
    return `${meta.projectName || 'Unspecified Project'} · Sold for ${formatPKRCompact(meta.salePrice)}`;
  }
  if (activity.type === 'PRICE_UPDATED') {
    return `${meta.projectName || 'Unspecified Project'} · ${formatPKRCompact(meta.oldPrice)} → ${formatPKRCompact(meta.newPrice)}`;
  }
  if (activity.type === 'EXPENSE_RECORDED') {
    return `${meta.category || 'Expense'} · ${formatPKRCompact(meta.amount)}${
      meta.paymentMethod ? ` · ${meta.paymentMethod}` : ''
    }`;
  }
  return '';
}

export function RecentActivityFeed({ activities = [], loading, error, onRetry }) {
  return (
    <Card
      title="Recent Activity"
      subtitle="Latest plot additions, price updates, sales, and expenses"
      bodyClassName="p-0"
    >
      {loading && activities.length === 0 ? (
        <div className="space-y-3 p-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              </div>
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
      ) : activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Plot changes and recorded expenses will appear here."
          className="px-5 py-12"
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {activities.map((item) => {
            const config = ACTIVITY_META[item.type] || {
              label: 'Activity',
              icon: Activity,
              badgeClass: 'bg-slate-100 text-slate-600',
            };
            const Icon = config.icon;
            const detail = formatActivityDetail(item);

            return (
              <li
                key={`${item.type}-${item.entityId}-${item.timestamp}`}
                className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70"
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.badgeClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {item.summary}
                    </p>
                    <time
                      dateTime={item.timestamp}
                      title={formatDate(item.timestamp)}
                      className="shrink-0 text-[11px] text-slate-400 tabular-nums"
                    >
                      {formatRelativeTime(item.timestamp)}
                    </time>
                  </div>
                  {detail && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {detail}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
