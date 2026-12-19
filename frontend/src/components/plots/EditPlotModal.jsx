import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, Save } from 'lucide-react';
import { Modal } from '../common/Modal';
import { plotService } from '../../services/plotService';
import {
  AREA_TYPES,
  NON_SOLD_STATUSES,
} from '../../constants/plotOptions';
import {
  PlotFormFields,
  parseOptionalNonNegative,
  parseOptionalPositivePrice,
} from './PlotFormFields';

function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function formFromPlot(plot) {
  const rawProject =
    plot?.projectId && typeof plot.projectId === 'object'
      ? plot.projectId._id
      : plot?.projectId;

  return {
    projectId: rawProject ? String(rawProject) : '',
    plotNumber: plot?.plotNumber || '',
    block: plot?.block || '',
    sector: plot?.sector || '',
    sizeMarla:
      plot?.sizeMarla === null || plot?.sizeMarla === undefined
        ? ''
        : String(plot.sizeMarla),
    areaType: plot?.areaType || '',
    demandPrice:
      plot?.demandPrice === null || plot?.demandPrice === undefined
        ? ''
        : String(plot.demandPrice),
    categories: Array.isArray(plot?.categories) ? [...plot.categories] : [],
    roadWidth:
      plot?.roadWidth === null || plot?.roadWidth === undefined
        ? ''
        : String(plot.roadWidth),
    status: plot?.status || 'Available',
    description: plot?.description || '',
    sellerNotes: plot?.sellerNotes || '',
    inventoryDate: toDateInputValue(plot?.inventoryDate),
    priceNote: '',
  };
}

export function EditPlotModal({
  open,
  plot,
  onClose,
  onUpdated,
  projectOptions = [],
}) {
  const [form, setForm] = useState(() => formFromPlot(plot));
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorTrigger, setErrorTrigger] = useState(0);
  const submittingRef = useRef(false);
  const [categoryDraft, setCategoryDraft] = useState('');

  useEffect(() => {
    if (!open || !plot) return;
    const initial = formFromPlot(plot);
    setForm(initial);
    setInitialSnapshot(JSON.stringify(initial));
    setFieldErrors({});
    setSubmitError(null);
    setSubmitting(false);
    setErrorTrigger(0);
    submittingRef.current = false;
    setCategoryDraft('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plot?._id]);

  const isDirty = useMemo(
    () => open && initialSnapshot !== '' && JSON.stringify(form) !== initialSnapshot,
    [open, form, initialSnapshot]
  );

  const projectsForForm = useMemo(() => {
    const options = [...projectOptions];
    const rawProject =
      plot?.projectId && typeof plot.projectId === 'object'
        ? plot.projectId
        : null;

    if (
      rawProject?._id &&
      rawProject.name &&
      !options.some((project) => String(project.id) === String(rawProject._id))
    ) {
      options.push({
        id: String(rawProject._id),
        name: rawProject.name,
      });
    }

    return options.sort((a, b) => a.name.localeCompare(b.name));
  }, [projectOptions, plot?.projectId]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setSubmitError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const validateSingleField = (field) => {
    if (field === 'plotNumber' && !form.plotNumber.trim()) {
      setFieldErrors((c) => ({ ...c, plotNumber: 'Plot number is required.' }));
    } else if (field === 'sizeMarla') {
      const res = parseOptionalNonNegative(form.sizeMarla, 'Plot size');
      if (res.error) setFieldErrors((c) => ({ ...c, sizeMarla: res.error }));
    } else if (field === 'demandPrice') {
      const res = parseOptionalPositivePrice(form.demandPrice);
      if (res.error) setFieldErrors((c) => ({ ...c, demandPrice: res.error }));
    } else if (field === 'roadWidth') {
      const res = parseOptionalNonNegative(form.roadWidth, 'Road width');
      if (res.error) setFieldErrors((c) => ({ ...c, roadWidth: res.error }));
    }
  };

  const addCategory = (rawValue) => {
    const value = String(rawValue || '').trim();
    if (!value) return;

    setSubmitError(null);
    setForm((current) => {
      if (
        current.categories.some(
          (category) => category.toLowerCase() === value.toLowerCase()
        )
      ) {
        return current;
      }
      return { ...current, categories: [...current.categories, value] };
    });
    setCategoryDraft('');
  };

  const removeCategory = (categoryToRemove) => {
    setSubmitError(null);
    setForm((current) => ({
      ...current,
      categories: current.categories.filter(
        (category) => category !== categoryToRemove
      ),
    }));
  };

  const handleCategoryKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addCategory(categoryDraft);
      return;
    }
    if (
      event.key === 'Backspace' &&
      categoryDraft === '' &&
      form.categories.length > 0
    ) {
      removeCategory(form.categories[form.categories.length - 1]);
    }
  };

  const handleClose = () => {
    if (submittingRef.current) return;
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!plot || submittingRef.current) return;

    const nextErrors = {};
    const plotNumber = form.plotNumber.trim();
    if (!plotNumber) {
      nextErrors.plotNumber = 'Plot number is required.';
    }

    const size = parseOptionalNonNegative(form.sizeMarla, 'Plot size');
    if (size.error) nextErrors.sizeMarla = size.error;

    const demandPrice = parseOptionalPositivePrice(form.demandPrice);
    if (demandPrice.error) nextErrors.demandPrice = demandPrice.error;

    const roadWidth = parseOptionalNonNegative(form.roadWidth, 'Road width');
    if (roadWidth.error) nextErrors.roadWidth = roadWidth.error;

    if (form.areaType && !AREA_TYPES.includes(form.areaType)) {
      nextErrors.areaType = 'Select a valid area type.';
    }

    const isSoldPlot = plot.status === 'Sold';
    if (!isSoldPlot && !NON_SOLD_STATUSES.includes(form.status)) {
      nextErrors.status = 'Select a valid status.';
    }

    if (
      form.inventoryDate &&
      Number.isNaN(new Date(form.inventoryDate).getTime())
    ) {
      nextErrors.inventoryDate = 'Enter a valid inventory date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError(null);
      setErrorTrigger((n) => n + 1);
      return;
    }

    const originalDemandPrice =
      plot.demandPrice === null || plot.demandPrice === undefined
        ? null
        : Number(plot.demandPrice);
    const priceChanged = demandPrice.value !== originalDemandPrice;

    const payload = {
      projectId: form.projectId || null,
      plotNumber,
      block: form.block.trim() || null,
      sector: form.sector.trim() || null,
      sizeMarla: size.value,
      areaType: form.areaType || null,
      demandPrice: demandPrice.value,
      categories: form.categories,
      roadWidth: roadWidth.value,
      description: form.description.trim(),
      sellerNotes: form.sellerNotes.trim(),
      inventoryDate: form.inventoryDate || null,
    };

    if (!isSoldPlot) {
      payload.status = form.status;
    }

    if (priceChanged && form.priceNote.trim()) {
      payload.priceNote = form.priceNote.trim();
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const updatedPlot = await plotService.updatePlot(plot._id, payload);
      onUpdated(updatedPlot, { type: 'edit', priceChanged });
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
          setFieldErrors((current) => ({
            ...current,
            ...detailFieldErrors,
          }));
          setErrorTrigger((n) => n + 1);
        }
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!plot) return null;

  const isSoldPlot = plot.status === 'Sold';

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={`Edit Plot ${plot.plotNumber}`}
      description="Update property details or demand price. Leave unknown fields blank."
      size="max-w-[640px]"
      isDirty={isDirty}
      errorTrigger={errorTrigger}
      footer={(requestClose) => (
        <>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--pd-text-secondary)] transition hover:bg-[var(--pd-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-plot-form"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-[var(--pd-radius-lg)] bg-[var(--pd-accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] focus-visible:ring-offset-2"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
        </>
      )}
    >
      <form id="edit-plot-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--pd-radius-lg)] border border-[var(--pd-negative-border)] bg-[var(--pd-negative-bg)] px-3.5 py-3 text-xs text-[var(--pd-negative)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {submitError.message || 'Could not update this plot.'}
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

        <PlotFormFields
          idPrefix="edit"
          form={form}
          fieldErrors={fieldErrors}
          onFieldChange={updateField}
          onFieldBlur={validateSingleField}
          categoryDraft={categoryDraft}
          onCategoryDraftChange={setCategoryDraft}
          onAddCategory={addCategory}
          onRemoveCategory={removeCategory}
          onCategoryKeyDown={handleCategoryKeyDown}
          projectOptions={projectsForForm}
          statusOptions={NON_SOLD_STATUSES}
          statusReadOnly={isSoldPlot}
          priceNote={form.priceNote}
          onPriceNoteChange={(value) => updateField('priceNote', value)}
          showPriceNote
          autofocus
          excludePlotId={plot._id}
        />
      </form>
    </Modal>
  );
}
