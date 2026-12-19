import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { plotService } from '../../services/plotService';
import { PLOT_STATUSES } from '../../constants/plotOptions';
import {
  formatPriceCompact,
  formatPriceExact,
} from '../../utils/plotFormatters';

function localDateInputValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

const STATUS_COPY = {
  Available: {
    label: 'Available',
    description: 'Open for sale and visible as available inventory.',
  },
  Reserved: {
    label: 'Reserved',
    description: 'Held for a prospective buyer.',
  },
  Unavailable: {
    label: 'Unavailable',
    description: 'Not currently offered for sale.',
  },
  Sold: {
    label: 'Sold',
    description: 'Record the final sale. Requires the actual sold price.',
  },
};

export function ManageStatusModal({ open, plot, onClose, onUpdated }) {
  const [nextStatus, setNextStatus] = useState('');
  const [soldPrice, setSoldPrice] = useState('');
  const [soldAt, setSoldAt] = useState(localDateInputValue);
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open || !plot) return;
    setNextStatus('');
    setSoldPrice('');
    setSoldAt(localDateInputValue());
    setNote('');
    setFieldErrors({});
    setSubmitError(null);
    setSubmitting(false);
    submittingRef.current = false;
    // Reset only when opening for a plot or when its current status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plot?._id, plot?.status]);

  if (!plot) return null;

  const isSold = plot.status === 'Sold';
  const availableTargets = PLOT_STATUSES.filter((status) => status !== plot.status);
  const demandPrice = formatPriceCompact(plot.demandPrice);
  const demandPriceExact = formatPriceExact(plot.demandPrice);

  const handleClose = () => {
    if (submittingRef.current) return;
    onClose();
  };

  const clearError = (field) => {
    setSubmitError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || isSold) return;

    const errors = {};
    if (!nextStatus) {
      errors.status = 'Select a new status.';
    } else if (!PLOT_STATUSES.includes(nextStatus)) {
      errors.status = 'Select a valid status.';
    } else if (nextStatus === plot.status) {
      errors.status = 'Select a status different from the current status.';
    }

    let numericSoldPrice = null;
    if (nextStatus === 'Sold') {
      if (soldPrice.trim() === '') {
        errors.soldPrice = 'Enter the actual sold price.';
      } else {
        numericSoldPrice = Number(soldPrice);
        if (!Number.isFinite(numericSoldPrice) || numericSoldPrice <= 0) {
          errors.soldPrice = 'Sold price must be a positive number.';
        }
      }

      if (soldAt && Number.isNaN(new Date(soldAt).getTime())) {
        errors.soldAt = 'Enter a valid sale date.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError(null);
      return;
    }

    const payload = { status: nextStatus };
    if (nextStatus === 'Sold') {
      payload.soldPrice = numericSoldPrice;
      if (soldAt) payload.soldAt = soldAt;
      if (note.trim()) payload.note = note.trim();
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const updatedPlot = await plotService.updatePlotStatus(plot._id, payload);
      onUpdated(updatedPlot, { type: 'status' });
    } catch (error) {
      setSubmitError(error);

      const details = Array.isArray(error?.details) ? error.details : [];
      if (details.length > 0) {
        const detailFieldErrors = {};
        details.forEach((detail) => {
          if (detail?.field && detail?.message) {
            detailFieldErrors[detail.field] = detail.message;
          }
        });
        if (Object.keys(detailFieldErrors).length > 0) {
          setFieldErrors((current) => ({ ...current, ...detailFieldErrors }));
        }
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const footer = isSold ? (
    <button
      type="button"
      onClick={handleClose}
      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
    >
      Close
    </button>
  ) : (
    <>
      <button
        type="button"
        onClick={handleClose}
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
      >
        Cancel
      </button>
      <button
        type="submit"
        form="manage-status-form"
        disabled={submitting || !nextStatus}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
      >
        {submitting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {submitting
          ? nextStatus === 'Sold'
            ? 'Recording sale…'
            : 'Updating…'
          : nextStatus === 'Sold'
            ? 'Mark as Sold'
            : nextStatus
              ? `Change to ${nextStatus}`
              : 'Update status'}
      </button>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Manage Status"
      description={`Plot ${plot.plotNumber}`}
      size="max-w-xl"
      footer={footer}
    >
      {isSold ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Current status</span>
            <StatusBadge status={plot.status} />
          </div>
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <p>
              This plot is already marked as Sold. Sold status is final and
              cannot be reverted to Available, Reserved, or Unavailable.
            </p>
          </div>
          {(plot.soldPrice !== null && plot.soldPrice !== undefined) && (
            <dl className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 px-4 py-3 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Sold price
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatPriceCompact(plot.soldPrice) || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Sale date
                </dt>
                <dd className="mt-1 text-xs font-medium text-slate-700">
                  {plot.soldAt
                    ? new Intl.DateTimeFormat('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }).format(new Date(plot.soldAt))
                    : 'Not specified'}
                </dd>
              </div>
            </dl>
          )}
        </div>
      ) : (
        <form id="manage-status-form" onSubmit={handleSubmit} noValidate className="space-y-5">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-3 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {submitError.message || 'Could not update plot status.'}
                </p>
                {Array.isArray(submitError.details) &&
                  submitError.details.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {submitError.details.map((detail, index) => (
                        <li key={`${detail.field || 'error'}-${index}`}>
                          {detail.field ? `${detail.field}: ` : ''}
                          {detail.message}
                        </li>
                      ))}
                    </ul>
                  )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3">
            <span className="text-xs text-slate-500">Current status</span>
            <StatusBadge status={plot.status} />
          </div>

          <fieldset>
            <legend className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              New status
            </legend>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availableTargets.map((status) => {
                const selected = nextStatus === status;
                const copy = STATUS_COPY[status];
                return (
                  <label
                    key={status}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3.5 py-3 transition focus-within:ring-2 focus-within:ring-indigo-500/30 ${
                      selected
                        ? 'border-indigo-300 bg-indigo-50/60 ring-1 ring-indigo-200'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="next-status"
                      value={status}
                      checked={selected}
                      onChange={() => {
                        setNextStatus(status);
                        setFieldErrors({});
                        setSubmitError(null);
                      }}
                      className="mt-0.5 h-3.5 w-3.5 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-slate-800">
                        {copy.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                        {copy.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {fieldErrors.status && (
              <p className="mt-1.5 text-[11px] text-rose-600">{fieldErrors.status}</p>
            )}
          </fieldset>

          {nextStatus === 'Sold' && (
            <div className="space-y-4 rounded-lg border border-indigo-100 bg-indigo-50/40 px-4 py-4">
              <div className="flex items-start gap-2.5 text-xs text-indigo-900">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
                <p className="leading-relaxed">
                  Marking this plot as Sold records the final sale, stores the
                  actual sold price separately from the demand price, and adds a
                  SOLD entry to price history. This action cannot be undone and
                  the plot cannot be reverted to another status.
                </p>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-indigo-100 pt-3">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  Current demand price
                </span>
                <span
                  className="text-xs font-semibold text-slate-700 tabular-nums"
                  title={demandPriceExact || undefined}
                >
                  {demandPrice || 'Not specified'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="status-sold-price"
                    className="mb-1.5 block text-[11px] font-medium text-slate-600"
                  >
                    Actual sold price (PKR) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="status-sold-price"
                    type="number"
                    min="1"
                    step="100000"
                    inputMode="numeric"
                    value={soldPrice}
                    onChange={(event) => {
                      setSoldPrice(event.target.value);
                      clearError('soldPrice');
                    }}
                    placeholder="e.g. 9500000"
                    aria-invalid={Boolean(fieldErrors.soldPrice)}
                    aria-describedby={
                      fieldErrors.soldPrice ? 'status-sold-price-error' : undefined
                    }
                    className={`w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      fieldErrors.soldPrice
                        ? 'border-rose-300 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-indigo-400'
                    }`}
                  />
                  {fieldErrors.soldPrice && (
                    <p id="status-sold-price-error" className="mt-1 text-[11px] text-rose-600">
                      {fieldErrors.soldPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="status-sold-at"
                    className="mb-1.5 block text-[11px] font-medium text-slate-600"
                  >
                    Sale date
                  </label>
                  <input
                    id="status-sold-at"
                    type="date"
                    value={soldAt}
                    onChange={(event) => {
                      setSoldAt(event.target.value);
                      clearError('soldAt');
                    }}
                    aria-invalid={Boolean(fieldErrors.soldAt)}
                    aria-describedby={
                      fieldErrors.soldAt ? 'status-sold-at-error' : undefined
                    }
                    className={`w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      fieldErrors.soldAt
                        ? 'border-rose-300 focus:ring-rose-500/20'
                        : 'border-slate-200 focus:border-indigo-400'
                    }`}
                  />
                  {fieldErrors.soldAt && (
                    <p id="status-sold-at-error" className="mt-1 text-[11px] text-rose-600">
                      {fieldErrors.soldAt}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-slate-400">
                    Used as the sale date in plot details and price history.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="status-sale-note"
                  className="mb-1.5 block text-[11px] font-medium text-slate-600"
                >
                  Sale note (optional)
                </label>
                <textarea
                  id="status-sale-note"
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Optional note recorded with the SOLD history entry"
                  className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
          )}

          {nextStatus && nextStatus !== 'Sold' && (
            <p className="text-[11px] leading-relaxed text-slate-500">
              Confirming changes the status to{' '}
              <span className="font-medium text-slate-700">{nextStatus}</span>.
              This can be changed again later; marking Sold is permanent.
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}
