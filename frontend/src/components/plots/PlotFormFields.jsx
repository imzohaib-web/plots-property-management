import React from 'react';
import { Plus, Tag, X } from 'lucide-react';
import { AREA_TYPES, ADD_PLOT_STATUSES } from '../../constants/plotOptions';
import { StatusBadge } from '../common/StatusBadge';

export const labelClass = 'mb-1.5 block text-[11px] font-medium text-slate-600';
export const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-sm transition placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function createEmptyPlotForm() {
  return {
    projectId: '',
    plotNumber: '',
    block: '',
    sector: '',
    sizeMarla: '',
    areaType: '',
    demandPrice: '',
    categories: [],
    roadWidth: '',
    status: 'Available',
    description: '',
    sellerNotes: '',
    inventoryDate: '',
    priceNote: '',
  };
}

export function parseOptionalNonNegative(rawValue, label) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return { value: null };
  }
  const numeric = Number(rawValue);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { error: `${label} must be a non-negative number.` };
  }
  return { value: numeric };
}

export function parseOptionalPositivePrice(rawValue) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return { value: null };
  }
  const numeric = Number(rawValue);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return { error: 'Demand price must be a positive number.' };
  }
  return { value: numeric };
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[11px] text-rose-600">
      {message}
    </p>
  );
}

function invalidClass(hasError) {
  return hasError ? 'border-rose-300 focus:ring-rose-500/20' : '';
}

/**
 * Shared Plot schema form fields used by both Add Plot and Edit Plot modals.
 * Field ids are prefixed (`add-*` / `edit-*`) so labels stay unique per modal.
 */
export function PlotFormFields({
  idPrefix = 'add',
  form,
  fieldErrors = {},
  onFieldChange,
  categoryDraft = '',
  onCategoryDraftChange,
  onAddCategory,
  onRemoveCategory,
  onCategoryKeyDown,
  categorySuggestions = [],
  projectOptions = [],
  statusOptions = ADD_PLOT_STATUSES,
  statusReadOnly = false,
  statusHelper = '',
  priceNote = '',
  onPriceNoteChange,
  showPriceNote = false,
  autofocus = true,
}) {
  const fieldId = (name) => `${idPrefix}-${name}`;
  const errorId = (name) => `${idPrefix}-${name}-error`;
  const describedBy = (name) => (fieldErrors[name] ? errorId(name) : undefined);

  return (
    <div className="space-y-5">
      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Plot Identity
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fieldId('plot-number')} className={labelClass}>
              Plot number <span className="text-rose-600">*</span>
            </label>
            <input
              id={fieldId('plot-number')}
              data-autofocus={autofocus ? true : undefined}
              type="text"
              value={form.plotNumber}
              onChange={(event) => onFieldChange('plotNumber', event.target.value)}
              placeholder="e.g. G-290"
              autoComplete="off"
              aria-invalid={Boolean(fieldErrors.plotNumber)}
              aria-describedby={describedBy('plotNumber')}
              className={`${inputClass} ${invalidClass(fieldErrors.plotNumber)}`}
            />
            <FieldError
              id={errorId('plotNumber')}
              message={fieldErrors.plotNumber}
            />
          </div>

          <div>
            <label htmlFor={fieldId('project')} className={labelClass}>
              Project
            </label>
            <select
              id={fieldId('project')}
              value={form.projectId}
              onChange={(event) => onFieldChange('projectId', event.target.value)}
              aria-invalid={Boolean(fieldErrors.projectId)}
              aria-describedby={describedBy('projectId')}
              className={`${inputClass} ${invalidClass(fieldErrors.projectId)}`}
            >
              <option value="">Unspecified / no project</option>
              {projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            <FieldError id={errorId('projectId')} message={fieldErrors.projectId} />
            <p className="mt-1 text-[10px] text-slate-400">
              Leave blank when the project is not confirmed.
            </p>
          </div>

          <div>
            <label htmlFor={fieldId('block')} className={labelClass}>
              Block
            </label>
            <input
              id={fieldId('block')}
              type="text"
              value={form.block}
              onChange={(event) => onFieldChange('block', event.target.value)}
              placeholder="e.g. G Block"
              autoComplete="off"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor={fieldId('sector')} className={labelClass}>
              Sector
            </label>
            <input
              id={fieldId('sector')}
              type="text"
              value={form.sector}
              onChange={(event) => onFieldChange('sector', event.target.value)}
              placeholder="e.g. P4"
              autoComplete="off"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 pt-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Property Details
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor={fieldId('size')} className={labelClass}>
              Size (marla)
            </label>
            <input
              id={fieldId('size')}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.sizeMarla}
              onChange={(event) => onFieldChange('sizeMarla', event.target.value)}
              placeholder="e.g. 5"
              aria-invalid={Boolean(fieldErrors.sizeMarla)}
              aria-describedby={describedBy('sizeMarla')}
              className={`${inputClass} ${invalidClass(fieldErrors.sizeMarla)}`}
            />
            <FieldError id={errorId('sizeMarla')} message={fieldErrors.sizeMarla} />
          </div>

          <div>
            <label htmlFor={fieldId('area-type')} className={labelClass}>
              Area type
            </label>
            <select
              id={fieldId('area-type')}
              value={form.areaType}
              onChange={(event) => onFieldChange('areaType', event.target.value)}
              aria-invalid={Boolean(fieldErrors.areaType)}
              aria-describedby={describedBy('areaType')}
              className={`${inputClass} ${invalidClass(fieldErrors.areaType)}`}
            >
              <option value="">Not specified</option>
              {AREA_TYPES.map((areaType) => (
                <option key={areaType} value={areaType}>
                  {areaType}
                </option>
              ))}
            </select>
            <FieldError id={errorId('areaType')} message={fieldErrors.areaType} />
          </div>

          <div>
            <label htmlFor={fieldId('road-width')} className={labelClass}>
              Road width (ft)
            </label>
            <input
              id={fieldId('road-width')}
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={form.roadWidth}
              onChange={(event) => onFieldChange('roadWidth', event.target.value)}
              placeholder="e.g. 40"
              aria-invalid={Boolean(fieldErrors.roadWidth)}
              aria-describedby={describedBy('roadWidth')}
              className={`${inputClass} ${invalidClass(fieldErrors.roadWidth)}`}
            />
            <FieldError id={errorId('roadWidth')} message={fieldErrors.roadWidth} />
          </div>

          <div>
            <label htmlFor={fieldId('demand-price')} className={labelClass}>
              Demand price (PKR)
            </label>
            <input
              id={fieldId('demand-price')}
              type="number"
              min="1"
              step="100000"
              inputMode="numeric"
              value={form.demandPrice}
              onChange={(event) => onFieldChange('demandPrice', event.target.value)}
              placeholder="e.g. 9500000"
              aria-invalid={Boolean(fieldErrors.demandPrice)}
              aria-describedby={describedBy('demandPrice')}
              className={`${inputClass} ${invalidClass(fieldErrors.demandPrice)}`}
            />
            <FieldError id={errorId('demandPrice')} message={fieldErrors.demandPrice} />
          </div>

          <div>
            <label htmlFor={fieldId('status')} className={labelClass}>
              Status
            </label>
            {statusReadOnly ? (
              <div className="flex min-h-[34px] flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <StatusBadge status={form.status} />
                <span className="text-[10px] text-slate-400">
                  Sold is final and cannot be changed.
                </span>
              </div>
            ) : (
              <select
                id={fieldId('status')}
                value={form.status}
                onChange={(event) => onFieldChange('status', event.target.value)}
                aria-invalid={Boolean(fieldErrors.status)}
                aria-describedby={describedBy('status')}
                className={`${inputClass} ${invalidClass(fieldErrors.status)}`}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            )}
            <FieldError id={errorId('status')} message={fieldErrors.status} />
            {statusHelper && (
              <p className="mt-1 text-[10px] text-slate-400">{statusHelper}</p>
            )}
          </div>

          <div>
            <label htmlFor={fieldId('inventory-date')} className={labelClass}>
              Inventory date
            </label>
            <input
              id={fieldId('inventory-date')}
              type="date"
              value={form.inventoryDate}
              onChange={(event) => onFieldChange('inventoryDate', event.target.value)}
              aria-invalid={Boolean(fieldErrors.inventoryDate)}
              aria-describedby={describedBy('inventoryDate')}
              className={`${inputClass} ${invalidClass(fieldErrors.inventoryDate)}`}
            />
            <FieldError
              id={errorId('inventoryDate')}
              message={fieldErrors.inventoryDate}
            />
          </div>
        </div>

        {showPriceNote && (
          <div className="mt-4">
            <label htmlFor={fieldId('price-note')} className={labelClass}>
              Price change note (optional)
            </label>
            <input
              id={fieldId('price-note')}
              type="text"
              value={priceNote}
              onChange={(event) => onPriceNoteChange?.(event.target.value)}
              placeholder="Included in price history only when the demand price changes"
              autoComplete="off"
              className={inputClass}
            />
          </div>
        )}

        <div className="mt-4">
          <label htmlFor={fieldId('category-input')} className={labelClass}>
            Categories / features
          </label>

          {form.categories.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {form.categories.map((category) => (
                <span
                  key={category}
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100"
                >
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  {category}
                  <button
                    type="button"
                    onClick={() => onRemoveCategory(category)}
                    className="rounded p-0.5 text-indigo-500 transition hover:bg-indigo-100 hover:text-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    aria-label={`Remove category ${category}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              id={fieldId('category-input')}
              type="text"
              value={categoryDraft}
              onChange={(event) => onCategoryDraftChange?.(event.target.value)}
              onKeyDown={onCategoryKeyDown}
              placeholder="Type a feature and press Enter (e.g. Corner)"
              autoComplete="off"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => onAddCategory(categoryDraft)}
              disabled={!categoryDraft.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>

          {categorySuggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-slate-400">Suggestions:</span>
              {categorySuggestions.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onAddCategory(category)}
                  className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-slate-100 pt-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Notes
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fieldId('description')} className={labelClass}>
              Description
            </label>
            <textarea
              id={fieldId('description')}
              rows={3}
              value={form.description}
              onChange={(event) => onFieldChange('description', event.target.value)}
              placeholder="Optional property description"
              className={`${inputClass} resize-y`}
            />
            <FieldError id={errorId('description')} message={fieldErrors.description} />
          </div>
          <div>
            <label htmlFor={fieldId('seller-notes')} className={labelClass}>
              Seller notes
            </label>
            <textarea
              id={fieldId('seller-notes')}
              rows={3}
              value={form.sellerNotes}
              onChange={(event) => onFieldChange('sellerNotes', event.target.value)}
              placeholder="Optional internal notes"
              className={`${inputClass} resize-y`}
            />
            <FieldError
              id={errorId('sellerNotes')}
              message={fieldErrors.sellerNotes}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
