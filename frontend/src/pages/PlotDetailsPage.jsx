import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Link,
  useLocation,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Pencil,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { usePlotDetails } from '../hooks/usePlotDetails';
import { usePlotHistory } from '../hooks/usePlotHistory';
import { usePlotReferenceData } from '../hooks/usePlotReferenceData';
import { StatusBadge } from '../components/common/StatusBadge';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { SectionError } from '../components/common/SectionError';
import { PriceHistorySection } from '../components/plots/PriceHistorySection';
import { PlotDetailsSkeleton } from '../components/plots/PlotDetailsSkeleton';
import { EditPlotModal } from '../components/plots/EditPlotModal';
import { ManageStatusModal } from '../components/plots/ManageStatusModal';
import { formatDate } from '../utils/formatters';
import {
  formatDateTime,
  formatMarla,
  formatPriceCompact,
  formatPriceExact,
  formatRoadWidth,
} from '../utils/plotFormatters';

const HISTORY_PAGE_SIZE = 10;

function NotSpecified() {
  return <span className="font-normal text-slate-400">Not specified</span>;
}

function TextValue({ value }) {
  if (value === null || value === undefined) return <NotSpecified />;
  const text = String(value).trim();
  if (!text) return <NotSpecified />;
  return <span>{text}</span>;
}

function DateValue({ value }) {
  if (!value) return <NotSpecified />;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <NotSpecified />;
  return <span>{formatDate(date)}</span>;
}

function DetailItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-xs font-medium text-slate-800">{children}</dd>
    </div>
  );
}

function PriceSummary({ amount, tone = 'default' }) {
  const compact = formatPriceCompact(amount);
  const exact = formatPriceExact(amount);

  if (!compact) return <NotSpecified />;

  return (
    <>
      <p
        className={`text-xl font-semibold tracking-tight tabular-nums ${
          tone === 'sold' ? 'text-indigo-700' : 'text-slate-900'
        }`}
        title={exact || undefined}
      >
        {compact}
      </p>
      {exact && exact !== compact && (
        <p className="mt-0.5 text-xs font-normal text-slate-400 tabular-nums">
          {exact}
        </p>
      )}
    </>
  );
}

function RecordRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className="text-right text-xs font-medium text-slate-700">
        {children}
      </dd>
    </div>
  );
}

export function PlotDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const outletContext = useOutletContext();
  const setHeaderTitle = outletContext?.setHeaderTitle;

  const {
    plot,
    loading,
    refreshing,
    error,
    refresh,
    applyPlot,
  } = usePlotDetails(id);

  const {
    projects: referenceProjects,
    categories: referenceCategories,
  } = usePlotReferenceData();

  const [historyPage, setHistoryPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  const {
    history,
    pagination: historyPagination,
    loading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
  } = usePlotHistory(id, {
    page: historyPage,
    limit: HISTORY_PAGE_SIZE,
    enabled: Boolean(plot),
  });

  useEffect(() => {
    setHistoryPage(1);
    setEditOpen(false);
    setStatusOpen(false);
    setSuccessMessage(null);
  }, [id]);

  useEffect(() => {
    if (!setHeaderTitle) return undefined;
    setHeaderTitle(plot ? `Plot ${plot.plotNumber}` : 'Plot Details');
    return () => setHeaderTitle(null);
  }, [setHeaderTitle, plot?.plotNumber]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const backTo = useMemo(() => {
    const from = location.state?.from;
    if (typeof from === 'string' && (from === '/plots' || from.startsWith('/plots?'))) {
      return from;
    }
    return '/plots';
  }, [location.state]);

  const projectOptions = useMemo(() => {
    const map = new Map();
    referenceProjects.forEach((project) => {
      if (project?.id && project?.name) {
        map.set(String(project.id), {
          id: String(project.id),
          name: project.name,
        });
      }
    });

    const plotProject = plot?.projectId;
    if (
      plotProject &&
      typeof plotProject === 'object' &&
      plotProject._id &&
      plotProject.name
    ) {
      map.set(String(plotProject._id), {
        id: String(plotProject._id),
        name: plotProject.name,
      });
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [referenceProjects, plot?.projectId]);

  const categoryOptions = useMemo(() => {
    const values = new Set(
      referenceCategories.filter(
        (category) => typeof category === 'string' && category.trim() !== ''
      )
    );
    (plot?.categories || []).forEach((category) => {
      if (typeof category === 'string' && category.trim() !== '') {
        values.add(category);
      }
    });
    return Array.from(values).sort((a, b) => a.localeCompare(b));
  }, [referenceCategories, plot?.categories]);

  const handlePlotUpdated = useCallback(
    (updatedPlot, meta = {}) => {
      setEditOpen(false);
      setStatusOpen(false);

      if (updatedPlot) {
        applyPlot(updatedPlot);
      }

      if (meta.type === 'edit') {
        setSuccessMessage(
          meta.priceChanged
            ? 'Plot updated successfully. The demand price change was recorded in price history.'
            : 'Plot updated successfully.'
        );
      } else if (meta.type === 'status') {
        setSuccessMessage(
          updatedPlot?.status === 'Sold'
            ? `Plot ${updatedPlot.plotNumber} was marked as Sold. The sale was recorded in price history.`
            : `Status changed to ${updatedPlot?.status || 'the selected status'}.`
        );
      }

      setHistoryPage(1);
      refresh();
      refreshHistory();
    },
    [applyPlot, refresh, refreshHistory]
  );

  if (loading && !plot) {
    return <PlotDetailsSkeleton />;
  }

  if (!plot) {
    const errorTitle =
      error?.status === 404
        ? 'Plot not found'
        : error?.status === 400
          ? 'Invalid plot ID'
          : 'Could not load plot';
    const errorMessage =
      error?.message && error.message !== errorTitle
        ? error.message
        : 'Check the plot link or return to Plot Inventory to select a plot.';

    return (
      <div className="space-y-5">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 rounded"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Plot Inventory
        </Link>

        <SectionError
          title={errorTitle}
          message={errorMessage}
          onRetry={refresh}
          className="mx-auto max-w-xl"
        />

        <div className="text-center">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Plot Inventory
          </Link>
        </div>
      </div>
    );
  }

  const isSold = plot.status === 'Sold';
  const projectName =
    plot.projectId &&
    typeof plot.projectId === 'object' &&
    plot.projectId.name
      ? plot.projectId.name
      : null;

  const categories = (plot.categories || []).filter(
    (category) => typeof category === 'string' && category.trim() !== ''
  );

  const mapApprovalValue =
    plot.mapApproved !== undefined
      ? plot.mapApproved
      : plot.mapApproval !== undefined
        ? plot.mapApproval
        : undefined;

  const sizeLabel =
    plot.sizeMarla === null || plot.sizeMarla === undefined
      ? null
      : formatMarla(plot.sizeMarla);
  const roadWidthLabel =
    plot.roadWidth === null || plot.roadWidth === undefined
      ? null
      : formatRoadWidth(plot.roadWidth);

  const hasSaleInfo =
    plot.status === 'Sold' ||
    (plot.soldPrice !== null && plot.soldPrice !== undefined) ||
    Boolean(plot.soldAt);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-slate-500 transition hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Plot Inventory
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              Plot {plot.plotNumber}
            </h2>
            <StatusBadge status={plot.status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {refreshing && (
            <span className="text-[11px] text-slate-400">Refreshing…</span>
          )}
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Plot
          </button>
          <button
            type="button"
            onClick={() => setStatusOpen(true)}
            disabled={isSold}
            title={
              isSold
                ? 'Sold plots cannot be reverted to another status'
                : 'Change plot status or record a sale'
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-card transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            {isSold ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Manage Status
          </button>
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-800"
        >
          <span className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span className="font-medium">{successMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="rounded p-0.5 text-emerald-600 transition hover:bg-emerald-100 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {error && (
        <ErrorBanner
          title="Could not refresh plot details"
          message={`${error.message || 'Failed to refresh plot details.'} Showing the last loaded plot.`}
          onRetry={() => {
            refresh();
            refreshHistory();
          }}
        />
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-labelledby="property-details-heading"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
        >
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3
              id="property-details-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Property details
            </h3>
          </div>

          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Project">
              <TextValue value={projectName} />
            </DetailItem>
            <DetailItem label="Plot number">
              <TextValue value={plot.plotNumber} />
            </DetailItem>
            <DetailItem label="Block">
              <TextValue value={plot.block} />
            </DetailItem>
            <DetailItem label="Sector">
              <TextValue value={plot.sector} />
            </DetailItem>
            <DetailItem label="Size">
              <TextValue value={sizeLabel} />
            </DetailItem>
            <DetailItem label="Area type">
              <TextValue value={plot.areaType} />
            </DetailItem>
            <DetailItem label="Road width">
              <TextValue value={roadWidthLabel} />
            </DetailItem>
            {mapApprovalValue !== undefined && (
              <DetailItem label="Map approval">
                {mapApprovalValue === null || mapApprovalValue === '' ? (
                  <NotSpecified />
                ) : typeof mapApprovalValue === 'boolean' ? (
                  <span>{mapApprovalValue ? 'Approved' : 'Not approved'}</span>
                ) : (
                  <TextValue value={mapApprovalValue} />
                )}
              </DetailItem>
            )}
          </dl>

          <div className="border-t border-slate-100 px-5 py-4">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Categories / features
            </p>
            <div className="mt-2">
              {categories.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((category) => (
                    <span
                      key={category}
                      className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {category}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs">
                  <NotSpecified />
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-slate-100 px-5 py-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Description
              </p>
              {plot.description?.trim() ? (
                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {plot.description}
                </p>
              ) : (
                <p className="mt-1.5 text-xs">
                  <NotSpecified />
                </p>
              )}
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Seller notes
              </p>
              {plot.sellerNotes?.trim() ? (
                <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {plot.sellerNotes}
                </p>
              ) : (
                <p className="mt-1.5 text-xs">
                  <NotSpecified />
                </p>
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <section
            aria-labelledby="valuation-heading"
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
          >
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3
                id="valuation-heading"
                className="text-sm font-semibold text-slate-900"
              >
                Valuation
              </h3>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Demand price
                </p>
                <div className="mt-1">
                  <PriceSummary amount={plot.demandPrice} />
                </div>
              </div>

              {hasSaleInfo && (
                <div className="border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Sold price
                    </p>
                    {isSold && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                        Final sale
                      </span>
                    )}
                  </div>
                  <div className="mt-1">
                    <PriceSummary amount={plot.soldPrice} tone="sold" />
                  </div>
                  <p className="mt-3 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Sale date
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-700">
                    <DateValue value={plot.soldAt} />
                  </p>
                </div>
              )}

              {!hasSaleInfo && (
                <p className="border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400">
                  No sale recorded. The actual sold price is stored separately
                  from the demand price when this plot is marked as Sold.
                </p>
              )}
            </div>
          </section>

          <section
            aria-labelledby="record-heading"
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
          >
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3
                id="record-heading"
                className="text-sm font-semibold text-slate-900"
              >
                Record
              </h3>
            </div>
            <dl className="space-y-3 px-5 py-4">
              <RecordRow label="Inventory date">
                <DateValue value={plot.inventoryDate} />
              </RecordRow>
              <RecordRow label="Created">
                {plot.createdAt ? formatDateTime(plot.createdAt) : 'Not specified'}
              </RecordRow>
              <RecordRow label="Last updated">
                {plot.updatedAt ? formatDateTime(plot.updatedAt) : 'Not specified'}
              </RecordRow>
            </dl>
          </section>
        </aside>
      </div>

      <PriceHistorySection
        history={history}
        pagination={historyPagination}
        loading={historyLoading}
        error={historyError}
        onRetry={refreshHistory}
        onPageChange={setHistoryPage}
      />

      <EditPlotModal
        open={editOpen}
        plot={plot}
        onClose={() => setEditOpen(false)}
        onUpdated={handlePlotUpdated}
        projectOptions={projectOptions}
        categoryOptions={categoryOptions}
      />

      <ManageStatusModal
        open={statusOpen}
        plot={plot}
        onClose={() => setStatusOpen(false)}
        onUpdated={handlePlotUpdated}
      />
    </div>
  );
}
