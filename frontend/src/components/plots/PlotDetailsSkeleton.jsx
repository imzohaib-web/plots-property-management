import React from 'react';

export function PlotDetailsSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading plot details" role="status">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-6 w-40 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-8 w-32 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-28 animate-pulse rounded bg-slate-200" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 border-t border-slate-100 p-5 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <div key={item} className="space-y-2">
                <div className="h-2.5 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-16 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-7 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex justify-between gap-4">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="space-y-4 p-5">
          {[0, 1].map((item) => (
            <div key={item} className="flex gap-3">
              <div className="h-8 w-8 animate-pulse rounded-full bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 animate-pulse rounded bg-slate-200" />
                <div className="h-2.5 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
