import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { formatNumber, formatPKR, formatPKRCompact } from '../../utils/formatters';
import { SectionError } from '../common/SectionError';

function splitCompactPKR(amount) {
  const formatted = formatPKRCompact(amount);
  const match = formatted.match(/^(-?PKR)\s+([^\s]+)(?:\s+(Cr|Lakh))?$/);
  if (!match) {
    return { prefix: '', value: formatted, unit: '' };
  }
  return {
    prefix: match[1],
    value: match[2],
    unit: match[3] || '',
  };
}

function SummarySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading summary metrics">
      <div className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-6 sm:p-7">
        <div className="h-3 w-44 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        <div className="mt-4 h-12 w-60 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
        <div className="mt-6 h-2 w-full animate-pulse motion-reduce:animate-none rounded-full bg-[var(--pd-bg-subtle)]" />
        <div className="mt-3 h-3 w-56 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
      </div>

      <div className="grid grid-cols-2 divide-y divide-[var(--pd-border)] border-y border-[var(--pd-border)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="space-y-2 py-4 sm:px-5 sm:first:pl-0 sm:last:pr-0">
            <div className="h-3 w-24 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
            <div className="h-7 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
          </div>
        ))}
      </div>

      <div className="h-3 w-48 animate-pulse motion-reduce:animate-none rounded bg-[var(--pd-bg-subtle)]" />
    </div>
  );
}

function SupportingStat({ label, value, tooltip }) {
  return (
    <div className="py-3.5 sm:px-5 sm:py-3 sm:first:pl-0 sm:last:pr-0">
      <p className="text-xs font-medium text-[var(--pd-text-muted)]">{label}</p>
      <p
        className="font-display mt-1 text-2xl font-semibold tracking-tight text-[var(--pd-text-primary)] tabular-nums"
        title={tooltip}
      >
        {value}
      </p>
    </div>
  );
}

export function SummaryCards({ overview, loading, error, onRetry }) {
  const demandValue = overview?.financialStatistics?.totalInventoryDemandValue ?? 0;
  const shouldReduceMotion = useReducedMotion();
  const countMotion = useMotionValue(shouldReduceMotion ? demandValue : 0);
  const [animatedDemand, setAnimatedDemand] = useState(
    shouldReduceMotion ? demandValue : 0
  );

  useEffect(() => {
    if (!overview) return undefined;

    if (shouldReduceMotion) {
      countMotion.set(demandValue);
      setAnimatedDemand(demandValue);
      return undefined;
    }

    const controls = animate(countMotion, demandValue, {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setAnimatedDemand(latest),
    });

    return () => controls.stop();
  }, [overview, countMotion, demandValue, shouldReduceMotion]);

  if (loading && !overview) {
    return <SummarySkeleton />;
  }

  if (!overview) {
    return (
      <SectionError
        title="Could not load dashboard summary"
        message={error || 'The server returned no overview data.'}
        onRetry={onRetry}
      />
    );
  }

  const plotStats = overview.plotStatistics || {};
  const financialStats = overview.financialStatistics || {};

  const totalPlots = plotStats.totalPlots ?? 0;
  const availablePlots = plotStats.availablePlots ?? 0;
  const reservedPlots = plotStats.reservedPlots ?? 0;
  const soldPlots = plotStats.soldPlots ?? 0;
  const unavailablePlots = plotStats.unavailablePlots ?? 0;

  const soldValue = financialStats.totalSoldValue ?? 0;
  const currentMonthExpenses = financialStats.currentMonthExpenses ?? 0;
  const totalExpenses = financialStats.totalExpenses ?? 0;

  const heroParts = splitCompactPKR(animatedDemand);

  const sellThroughPct =
    totalPlots > 0
      ? `${((soldPlots / totalPlots) * 100).toFixed(1).replace(/\.0$/, '')}%`
      : '0%';

  const avgDemandPerPlot = totalPlots > 0 ? demandValue / totalPlots : 0;

  const barSegments = [
    {
      key: 'Available',
      count: availablePlots,
      color: 'var(--pd-status-available)',
    },
    ...(reservedPlots > 0
      ? [
          {
            key: 'Reserved',
            count: reservedPlots,
            color: 'var(--pd-warning)',
          },
        ]
      : []),
    {
      key: 'Sold',
      count: soldPlots,
      color: 'var(--pd-status-sold)',
    },
  ];

  const barTotal = barSegments.reduce((sum, seg) => sum + seg.count, 0);

  return (
    <div className="space-y-5">
      {/* 1) Hero Block */}
      <section
        aria-label="Total inventory demand value"
        className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-6 text-[var(--pd-text-primary)] sm:p-7"
      >
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--pd-text-muted)]">
          Total inventory demand value
        </p>

        <div
          className="mt-2.5 flex items-baseline gap-2"
          title={`Exact: ${formatPKR(demandValue)}`}
        >
          {heroParts.prefix && (
            <span className="text-lg font-medium tracking-tight text-[var(--pd-text-muted)] sm:text-xl">
              {heroParts.prefix}
            </span>
          )}
          <span className="font-display text-4xl font-semibold tracking-tight text-[var(--pd-text-primary)] sm:text-5xl tabular-nums">
            {heroParts.value}
          </span>
          {heroParts.unit && (
            <span className="text-xl font-medium tracking-tight text-[var(--pd-text-muted)] sm:text-2xl">
              {heroParts.unit}
            </span>
          )}
        </div>

        {/* Single proportional bar of Available / Reserved / Sold */}
        <div className="mt-6 space-y-2.5">
          <div
            className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--pd-bg-subtle)]"
            role="img"
            aria-label={`Plot breakdown: ${barSegments
              .map((s) => `${s.key} ${formatNumber(s.count)}`)
              .join(', ')}`}
          >
            {barTotal > 0 &&
              barSegments.map((seg) => {
                const pct = (seg.count / barTotal) * 100;
                if (pct <= 0) return null;
                return (
                  <motion.div
                    key={seg.key}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      width: `${pct}%`,
                      transformOrigin: 'left',
                      backgroundColor: seg.color,
                    }}
                    title={`${seg.key}: ${formatNumber(seg.count)}`}
                  />
                );
              })}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--pd-text-muted)] tabular-nums">
            {barSegments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span>
                  {seg.key}{' '}
                  <strong className="font-semibold text-[var(--pd-text-primary)]">
                    {formatNumber(seg.count)}
                  </strong>
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2) Quiet row of 4 supporting stats separated by hairlines */}
      <section
        aria-label="Supporting portfolio metrics"
        className="grid grid-cols-1 divide-y divide-[var(--pd-border)] border-y border-[var(--pd-border)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4"
      >
        <SupportingStat
          label="Total plots"
          value={formatNumber(totalPlots)}
          tooltip={
            unavailablePlots > 0
              ? `${formatNumber(unavailablePlots)} marked unavailable`
              : `${formatNumber(totalPlots)} total plots`
          }
        />
        <SupportingStat
          label="Sold value"
          value={formatPKRCompact(soldValue)}
          tooltip={`Exact: ${formatPKR(soldValue)}`}
        />
        <SupportingStat
          label="Sell-through rate"
          value={sellThroughPct}
          tooltip={`${formatNumber(soldPlots)} sold of ${formatNumber(totalPlots)} plots`}
        />
        <SupportingStat
          label="Avg demand per plot"
          value={formatPKRCompact(avgDemandPerPlot)}
          tooltip={`Exact: ${formatPKR(avgDemandPerPlot)}`}
        />
      </section>

      {/* 3) Collapsed single-line expense item */}
      <p className="text-xs text-[var(--pd-text-muted)] tabular-nums">
        Current month expenses:{' '}
        <span
          className="font-medium text-[var(--pd-text-primary)]"
          title={`Exact: ${formatPKR(currentMonthExpenses)} · All-time: ${formatPKR(totalExpenses)}`}
        >
          {formatPKRCompact(currentMonthExpenses)}
        </span>
      </p>
    </div>
  );
}
