import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export function SectionError({
  title = 'Could not load this section',
  message,
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-lg border border-rose-200 bg-rose-50/60 px-5 py-10 text-center ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-medium text-rose-900">{title}</p>
      {message && <p className="mt-1 max-w-sm text-xs text-rose-700">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
