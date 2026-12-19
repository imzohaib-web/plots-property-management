import React from 'react';

function DesktopRowSkeleton() {
  return (
    <div className="flex items-center gap-4 border-b border-[var(--pd-border)] px-5 py-3.5">
      <div className="h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="h-3.5 w-36 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="h-3.5 w-24 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="ml-auto h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      <div className="h-6 w-8 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-2.5 w-16 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          <div className="h-4 w-32 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        </div>
        <div className="h-5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      </div>
      <div className="mt-3 flex gap-4">
        <div className="space-y-1.5">
          <div className="h-2.5 w-12 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          <div className="h-3.5 w-24 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          <div className="h-3.5 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        </div>
      </div>
    </div>
  );
}

export function ExpenseSkeleton() {
  return (
    <>
      <div className="hidden lg:block" aria-hidden="true">
        <div className="flex items-center gap-4 border-b border-[var(--pd-border)] bg-[var(--pd-bg-subtle)] px-5 py-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-2.5 w-16 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-border)]"
            />
          ))}
        </div>
        {Array.from({ length: 6 }).map((_, index) => (
          <DesktopRowSkeleton key={index} />
        ))}
      </div>

      <div className="space-y-3 p-4 lg:hidden" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>

      <span className="sr-only" role="status">
        Loading office expenses…
      </span>
    </>
  );
}
