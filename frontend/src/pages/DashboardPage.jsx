import React from 'react';
import { RefreshCw } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { useDashboardData } from '../hooks/useDashboardData';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SummaryCards } from '../components/dashboard/SummaryCards';
import { NeedsAttentionPanel } from '../components/dashboard/NeedsAttentionPanel';
import { OfficeExpensesSection } from '../components/dashboard/OfficeExpensesSection';
import { ProjectOverviewTable } from '../components/dashboard/ProjectOverviewTable';
import { RecentActivityFeed } from '../components/dashboard/RecentActivityFeed';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

function sectionMotionProps(index) {
  return {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: 0.24,
      delay: index * 0.04,
      ease: EASE_OUT_EXPO,
    },
  };
}

export function DashboardPage() {
  const {
    overview,
    inventory,
    expenses,
    recentActivity,
    loading,
    refreshing,
    error,
    sectionErrors,
    lastUpdated,
    refresh,
  } = useDashboardData();

  return (
    <MotionConfig reducedMotion="user">
      <div className="pd-dashboard space-y-6">
        {/* Toolbar */}
        <motion.div
          {...sectionMotionProps(0)}
          className="flex flex-col justify-between gap-3 border-b border-[var(--pd-border)] pb-4 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-xs font-medium text-[var(--pd-text-secondary)]">
              Live portfolio inventory, valuation, and office expense ledger
            </p>
          </div>

          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-[var(--pd-text-muted)] tabular-nums">
                Updated{' '}
                {lastUpdated.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            <button
              type="button"
              onClick={refresh}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-1.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border-strong)] bg-[var(--pd-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-primary)] transition-colors duration-150 hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[var(--pd-text-secondary)] ${
                  refreshing ? 'animate-spin motion-reduce:animate-none' : ''
                }`}
                aria-hidden="true"
              />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </motion.div>

        {/* API Error */}
        {error && (
          <ErrorBanner
            title="Could not load dashboard metrics"
            message={error}
            onRetry={refresh}
          />
        )}

        {/* Tier 1: Hero Valuation & Supporting Figures */}
        <motion.div {...sectionMotionProps(1)}>
          <SummaryCards
            overview={overview}
            loading={loading}
            error={sectionErrors.overview}
            onRetry={refresh}
          />
        </motion.div>

        {/* Needs Attention Panel */}
        <motion.div {...sectionMotionProps(2)}>
          <NeedsAttentionPanel overview={overview} />
        </motion.div>

        {/* Tier 2: Merged Projects Section */}
        <motion.div {...sectionMotionProps(3)}>
          <ProjectOverviewTable
            byProject={inventory?.byProject || []}
            availableByProject={inventory?.availableByProject || []}
            loading={loading}
            error={sectionErrors.inventory}
            onRetry={refresh}
          />
        </motion.div>

        {/* Tier 3: Unified Office Expenses */}
        <motion.div {...sectionMotionProps(4)}>
          <OfficeExpensesSection
            monthlyChart={expenses?.monthlyChart || []}
            byCategory={expenses?.byCategory || []}
            loading={loading}
            error={sectionErrors.expenses}
            onRetry={refresh}
          />
        </motion.div>

        {/* Tier 4: Recent Activity */}
        <motion.div {...sectionMotionProps(4)}>
          <RecentActivityFeed
            activities={recentActivity?.activities || []}
            loading={loading}
            error={sectionErrors.recentActivity}
            onRetry={refresh}
          />
        </motion.div>
      </div>
    </MotionConfig>
  );
}
