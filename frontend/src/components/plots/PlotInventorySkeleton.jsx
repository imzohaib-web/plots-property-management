import React from 'react';

function DesktopRowSkeleton() {
  return (
    <div className="flex items-center gap-4 border-b border-slate-100 px-5 py-3.5">
      <div className="h-3.5 w-16 animate-pulse rounded bg-slate-200" />
      <div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
      <div className="h-3.5 w-16 animate-pulse rounded bg-slate-100" />
      <div className="h-3.5 w-14 animate-pulse rounded bg-slate-100" />
      <div className="h-3.5 w-20 animate-pulse rounded bg-slate-100" />
      <div className="ml-auto h-3.5 w-20 animate-pulse rounded bg-slate-100" />
      <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-2.5 w-10 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
      </div>
      <div className="mt-2 h-3 w-40 animate-pulse rounded bg-slate-100" />
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="h-2.5 w-10 animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-4 h-8 w-full animate-pulse rounded bg-slate-100" />
    </div>
  );
}

export function PlotInventorySkeleton() {
  return (
    <>
      <div className="hidden lg:block" aria-hidden="true">
        <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-2.5 w-16 animate-pulse rounded bg-slate-200"
            />
          ))}
        </div>
        {Array.from({ length: 8 }).map((_, index) => (
          <DesktopRowSkeleton key={index} />
        ))}
      </div>

      <div className="space-y-3 p-4 lg:hidden" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>

      <span className="sr-only" role="status">
        Loading plot inventory…
      </span>
    </>
  );
}
