import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, Plus } from 'lucide-react';
import { Modal } from '../common/Modal';
import { plotService } from '../../services/plotService';
import { AREA_TYPES, ADD_PLOT_STATUSES } from '../../constants/plotOptions';
import {
  PlotFormFields,
  createEmptyPlotForm,
  parseOptionalNonNegative,
  parseOptionalPositivePrice,
} from './PlotFormFields';

export function AddPlotModal({
  open,
  onClose,
  onCreated,
  projectOptions = [],
  categoryOptions = [],
}) {
  const [form, setForm] = useState(createEmptyPlotForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [categoryDraft, setCategoryDraft] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(createEmptyPlotForm());
    setFieldErrors({});
    setSubmitError(null);
    setSubmitting(false);
    submittingRef.current = false;
    setCategoryDraft('');
  }, [open]);

  const categorySuggestions = useMemo(
    () =>
      categoryOptions
        .filter(
          (category) =>
            !form.categories.some(
              (selected) => selected.toLowerCase() === category.toLowerCase()
            )
        )
        .slice(0, 10),
    [categoryOptions, form.categories]
  );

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
    if (submittingRef.current) return;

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
    if (!ADD_PLOT_STATUSES.includes(form.status)) {
      nextErrors.status = 'Select a valid status.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError(null);
      return;
    }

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
      status: form.status,
      description: form.description.trim(),
      sellerNotes: form.sellerNotes.trim(),
      inventoryDate: form.inventoryDate || null,
    };

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const createdPlot = await plotService.createPlot(payload);
      onCreated(createdPlot);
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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add Plot"
      description="Create a new inventory record. Leave unknown details blank rather than guessing."
      size="max-w-3xl"
      footer={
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
            form="add-plot-form"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {submitting ? 'Creating…' : 'Create plot'}
          </button>
        </>
      }
    >
      <form id="add-plot-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-3 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {submitError.message || 'Could not create this plot.'}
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
          idPrefix="add"
          form={form}
          fieldErrors={fieldErrors}
          onFieldChange={updateField}
          categoryDraft={categoryDraft}
          onCategoryDraftChange={setCategoryDraft}
          onAddCategory={addCategory}
          onRemoveCategory={removeCategory}
          onCategoryKeyDown={handleCategoryKeyDown}
          categorySuggestions={categorySuggestions}
          projectOptions={projectOptions}
          statusOptions={ADD_PLOT_STATUSES}
          statusHelper="Sold status is recorded from the plot details page after creation."
          autofocus
        />
      </form>
    </Modal>
  );
}
