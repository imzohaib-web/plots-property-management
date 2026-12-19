import React from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  HandCoins,
  History,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import {
  formatDateTime,
  formatPriceCompact,
  formatPriceExact,
} from '../../utils/plotFormatters';

function PriceValue({ amount, tone = 'default' }) {
  const compact = formatPriceCompact(amount);
  const exact = formatPriceExact(amount);

  if (!compact) {
    return <span className="text-xs font-medium text-slate-400">Not specified</span>;
  }

  return (
    <span
      className={`block text-xs font-semibold tabular-nums ${
        tone === 'sold' ? 'text-indigo-700' : 'text-slate-900'
      }`}
      title={exact || undefined}
    >
      {compact}
      {exact && exact !== compact && (
        <span className="mt-0.5 block text-[10px] font-normal text-slate-400">
          {exact}
        </span>
      )}
    </span>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-4 px-5 py-5" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex animate-pulse gap-3.5">
          <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-40 rounded bg-slate-100" />
            <div className="h-2.5 w-24 rounded bg-slate-100" />
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="h-7 rounded bg-slate-100" />
              <div className="h-7 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PriceHistorySection({
  history = [],
  pagination = null,
  loading = false,
  error = null,
  onRetry,
  onPageChange,
}) {
  const total = pagination?.total || 0;
  const totalPages = Math.max(1, pagination?.totalPages || 1);
  const currentPage = Math.min(pagination?.page || 1, totalPages);
  const showPagination = Boolean(pagination && pagination.totalPages > 1);

  return (
    <section
      aria-labelledby="price-history-heading"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="min-w-0">
          <h3
            id="price-history-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Price history
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Recorded demand price changes and completed sale events.
          </p>
        </div>
        {!loading && !error && total > 0 && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
            {total} {total === 1 ? 'event' : 'events'}
          </span>
        )}
      </div>

      {loading && <HistorySkeleton />}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 px-5 py-5 text-xs text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">Could not load price history</p>
              <p className="mt-0.5 text-rose-700">
                {error.message || 'Failed to load price history.'}
              </p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <EmptyState
          icon={History}
          title="No price history yet"
          description="Demand price changes and completed sales will be recorded here automatically."
          className="px-5"
        />
      )}

      {!loading && !error && history.length > 0 && (
        <>
          <ol className="divide-y divide-slate-100">
            {history.map((event) => {
              const isSold = event.eventType === 'SOLD';
              const Icon = isSold ? HandCoins : TrendingUp;
              const eventTitle = isSold ? 'Plot marked as Sold' : 'Demand price updated';
              const eventTypeLabel = event.eventType || 'EVENT';

              return (
                <li key={event._id} className="flex gap-3.5 px-5 py-4">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ${
                      isSold
                        ? 'bg-indigo-50 text-indigo-600 ring-indigo-100'
                        : 'bg-emerald-50 text-emerald-600 ring-emerald-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {eventTitle}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(event.changedAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ring-inset ${
                          isSold
                            ? 'bg-indigo-50 text-indigo-700 ring-indigo-200'
                            : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        }`}
                      >
                        {eventTypeLabel}
                      </span>
                    </div>

                    <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          Previous price
                        </dt>
                        <dd className="mt-1">
                          <PriceValue amount={event.oldPrice} />
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {isSold ? 'Sold price' : 'New price'}
                        </dt>
                        <dd className="mt-1">
                          <PriceValue
                            amount={isSold ? event.salePrice : event.newPrice}
                            tone={isSold ? 'sold' : 'default'}
                          />
                        </dd>
                      </div>
                    </dl>

                    {event.note && (
                      <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
                        <span className="font-medium text-slate-500">Note:</span>{' '}
                        {event.note}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {showPagination && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
              <p className="text-xs text-slate-500 tabular-nums">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
