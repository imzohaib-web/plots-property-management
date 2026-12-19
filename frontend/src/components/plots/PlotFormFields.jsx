import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight, Plus, X } from 'lucide-react';
import { AREA_TYPES, ADD_PLOT_STATUSES } from '../../constants/plotOptions';
import { plotService } from '../../services/plotService';
import { formatPKRCompact } from '../../utils/formatters';
import { formatPricePerMarla } from '../../utils/plotFormatters';
import { StatusBadge } from '../common/StatusBadge';
import {
  DatePickerField,
  MoneyInput,
  StyledCombobox,
  StyledSelect,
  fieldInputClass,
  fieldLabelClass,
  getTodayISO,
  invalidFieldClass,
} from '../common/FormControls';

export const PRESET_PLOT_FEATURES = [
  'Corner',
  'Semi Corner',
  'Pair',
  'Pair Plots',
  'Front Back Open',
  'Map Approved',
  'Rare Item',
];

export function normalizeLocationToken(rawValue, kind = 'block') {
  const collapsed = String(rawValue || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!collapsed) return '';

  // Prevent accidental "Block I Block" or "Sector P4 Sector"
  if (kind === 'block') {
    const withoutLeading = collapsed.replace(/^block\s+/i, '');
    const base = withoutLeading.replace(/\s+block$/i, '').trim();
    if (/^[a-z0-9]{1,3}$/i.test(base)) {
      return `${base.toUpperCase()} Block`;
    }
    return collapsed;
  }

  if (kind === 'sector') {
    const withoutLeading = collapsed.replace(/^sector\s+/i, '').trim();
    return withoutLeading.replace(/^[a-z]/, (c) => c.toUpperCase());
  }

  return collapsed;
}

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
    inventoryDate: getTodayISO(),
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
    <p id={id} className="mt-1 text-[11px] font-medium text-[var(--pd-negative)]">
      {message}
    </p>
  );
}

/**
 * Shared Plot schema form fields used by both Add Plot and Edit Plot modals.
 */
export function PlotFormFields({
  idPrefix = 'add',
  form,
  fieldErrors = {},
  onFieldChange,
  onFieldBlur,
  categoryDraft = '',
  onCategoryDraftChange,
  onAddCategory,
  onRemoveCategory,
  onCategoryKeyDown,
  projectOptions = [],
  statusOptions = ADD_PLOT_STATUSES,
  statusReadOnly = false,
  priceNote = '',
  onPriceNoteChange,
  showPriceNote = false,
  autofocus = true,
  excludePlotId = null,
}) {
  const [notesOpen, setNotesOpen] = useState(
    Boolean(form.description?.trim() || form.sellerNotes?.trim())
  );
  const [newProjectHint, setNewProjectHint] = useState(false);
  const [blockSuggestions, setBlockSuggestions] = useState([]);
  const [sectorSuggestions, setSectorSuggestions] = useState([]);
  const [duplicateWarning, setDuplicateWarning] = useState(null);

  const fieldId = (name) => `${idPrefix}-${name}`;
  const errorId = (name) => `${idPrefix}-${name}-error`;
  const describedBy = (name) => (fieldErrors[name] ? errorId(name) : undefined);

  // Load Block & Sector suggestions for the selected project
  useEffect(() => {
    let active = true;
    const params = { limit: 100 };
    if (form.projectId) {
      params.projectId = form.projectId;
    }

    plotService
      .getPlots(params)
      .then(({ plots }) => {
        if (!active) return;
        const blocks = new Map();
        const sectors = new Map();
        plots.forEach((p) => {
          if (p.block) {
            const norm = normalizeLocationToken(p.block, 'block');
            if (norm && !blocks.has(norm.toLowerCase())) {
              blocks.set(norm.toLowerCase(), norm);
            }
          }
          if (p.sector) {
            const norm = normalizeLocationToken(p.sector, 'sector');
            if (norm && !sectors.has(norm.toLowerCase())) {
              sectors.set(norm.toLowerCase(), norm);
            }
          }
        });
        setBlockSuggestions(
          Array.from(blocks.values())
            .sort((a, b) => a.localeCompare(b))
            .map((v) => ({ value: v, label: v }))
        );
        setSectorSuggestions(
          Array.from(sectors.values())
            .sort((a, b) => a.localeCompare(b))
            .map((v) => ({ value: v, label: v }))
        );
      })
      .catch(() => {
        // Ignore suggestion fetch failures
      });

    return () => {
      active = false;
    };
  }, [form.projectId]);

  // Debounced duplicate plot number check within the project
  useEffect(() => {
    const trimmed = String(form.plotNumber || '').trim();
    if (!trimmed) {
      setDuplicateWarning(null);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(() => {
      const params = { search: trimmed, limit: 10 };
      if (form.projectId) {
        params.projectId = form.projectId;
      }
      plotService
        .getPlots(params)
        .then(({ plots }) => {
          if (!active) return;
          const match = plots.find(
            (p) =>
              p._id !== excludePlotId &&
              String(p.plotNumber || '').trim().toLowerCase() ===
                trimmed.toLowerCase()
          );
          if (match) {
            const projLabel =
              match.projectId && typeof match.projectId === 'object'
                ? match.projectId.name
                : 'Unspecified';
            setDuplicateWarning(
              `Plot ${match.plotNumber} already exists in ${projLabel}.`
            );
          } else {
            setDuplicateWarning(null);
          }
        })
        .catch(() => {
          if (active) setDuplicateWarning(null);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.plotNumber, form.projectId, excludePlotId]);

  const projectComboboxOptions = useMemo(
    () => projectOptions.map((p) => ({ value: p.id, label: p.name })),
    [projectOptions]
  );

  const areaTypeOptions = useMemo(
    () => [
      { value: '', label: 'Not specified' },
      ...AREA_TYPES.map((a) => ({ value: a, label: a })),
    ],
    []
  );

  const statusSelectOptions = useMemo(
    () => statusOptions.map((s) => ({ value: s, label: s })),
    [statusOptions]
  );

  const toggleFeature = (feature) => {
    const exists = form.categories.some(
      (c) => c.toLowerCase() === feature.toLowerCase()
    );
    if (exists) {
      const exact = form.categories.find(
        (c) => c.toLowerCase() === feature.toLowerCase()
      );
      onRemoveCategory(exact);
    } else {
      onAddCategory(feature);
    }
  };

  const customCategories = form.categories.filter(
    (cat) =>
      !PRESET_PLOT_FEATURES.some(
        (preset) => preset.toLowerCase() === cat.toLowerCase()
      )
  );

  const sizeNum = Number(form.sizeMarla);
  const priceNum = Number(form.demandPrice);
  const showLiveSummary =
    form.sizeMarla !== '' &&
    form.demandPrice !== '' &&
    Number.isFinite(sizeNum) &&
    sizeNum > 0 &&
    Number.isFinite(priceNum) &&
    priceNum > 0;
  const perMarlaText = showLiveSummary
    ? formatPricePerMarla(priceNum, sizeNum)
    : null;

  return (
    <div className="space-y-6">
      {/* 1. Identity */}
      <section>
        <h3 className="text-xs font-semibold tracking-tight text-[var(--pd-text-primary)]">
          Identity
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fieldId('plot-number')} className={fieldLabelClass}>
              Plot number{' '}
              <span className="text-[var(--pd-negative)]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={fieldId('plot-number')}
              data-autofocus={autofocus ? true : undefined}
              type="text"
              value={form.plotNumber}
              onChange={(event) => onFieldChange('plotNumber', event.target.value)}
              onBlur={() => onFieldBlur?.('plotNumber')}
              placeholder="e.g. G-290"
              autoComplete="off"
              aria-invalid={Boolean(fieldErrors.plotNumber)}
              aria-describedby={describedBy('plotNumber')}
              className={`${fieldInputClass} font-mono tabular-nums ${
                fieldErrors.plotNumber ? invalidFieldClass : ''
              }`}
            />
            <FieldError
              id={errorId('plotNumber')}
              message={fieldErrors.plotNumber}
            />
            {duplicateWarning && !fieldErrors.plotNumber && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[var(--pd-warning-text)]">
                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{duplicateWarning}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor={fieldId('project')} className={fieldLabelClass}>
              Project{' '}
              <span
                className="text-[11px] font-normal text-[var(--pd-text-muted)]"
                title="Recommended"
              >
                (recommended)
              </span>
            </label>
            <StyledCombobox
              id={fieldId('project')}
              value={form.projectId}
              onChange={(val) => {
                setNewProjectHint(false);
                onFieldChange('projectId', val);
              }}
              options={projectComboboxOptions}
              placeholder="Select project..."
              secondaryOption={{ value: '', label: 'Not decided yet' }}
              onNewOptionClick={() => setNewProjectHint(true)}
              newOptionLabel="+ New project"
              hasError={Boolean(fieldErrors.projectId)}
              ariaDescribedBy={describedBy('projectId')}
            />
            <FieldError id={errorId('projectId')} message={fieldErrors.projectId} />
            {newProjectHint ? (
              <p className="mt-1 text-[11px] text-[var(--pd-warning-text)]">
                New projects must be created in the backend database. Choose &ldquo;Not decided yet&rdquo; and note the project name in Notes.
              </p>
            ) : !form.projectId ? (
              <p className="mt-1 text-[11px] text-[var(--pd-text-muted)]">
                Plots without a project are hard to track.
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor={fieldId('block')} className={fieldLabelClass}>
              Block
            </label>
            <StyledCombobox
              id={fieldId('block')}
              value={form.block}
              onChange={(val) => onFieldChange('block', val)}
              options={blockSuggestions}
              placeholder="e.g. G Block"
              allowCustom
              normalizeCustom={(raw) => normalizeLocationToken(raw, 'block')}
            />
          </div>

          <div>
            <label htmlFor={fieldId('sector')} className={fieldLabelClass}>
              Sector
            </label>
            <StyledCombobox
              id={fieldId('sector')}
              value={form.sector}
              onChange={(val) => onFieldChange('sector', val)}
              options={sectorSuggestions}
              placeholder="e.g. P4"
              allowCustom
              normalizeCustom={(raw) => normalizeLocationToken(raw, 'sector')}
            />
          </div>
        </div>
      </section>

      {/* 2. Details */}
      <section className="border-t border-[var(--pd-border)] pt-5">
        <h3 className="text-xs font-semibold tracking-tight text-[var(--pd-text-primary)]">
          Details
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fieldId('size')} className={fieldLabelClass}>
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
              onBlur={() => onFieldBlur?.('sizeMarla')}
              placeholder="e.g. 5"
              aria-invalid={Boolean(fieldErrors.sizeMarla)}
              aria-describedby={describedBy('sizeMarla')}
              className={`${fieldInputClass} tabular-nums ${
                fieldErrors.sizeMarla ? invalidFieldClass : ''
              }`}
            />
            <FieldError id={errorId('sizeMarla')} message={fieldErrors.sizeMarla} />
          </div>

          <div>
            <label htmlFor={fieldId('area-type')} className={fieldLabelClass}>
              Area type
            </label>
            <StyledSelect
              id={fieldId('area-type')}
              value={form.areaType}
              onChange={(val) => onFieldChange('areaType', val)}
              options={areaTypeOptions}
              placeholder="Not specified"
              hasError={Boolean(fieldErrors.areaType)}
              ariaDescribedBy={describedBy('areaType')}
            />
            <FieldError id={errorId('areaType')} message={fieldErrors.areaType} />
          </div>

          <div>
            <label htmlFor={fieldId('road-width')} className={fieldLabelClass}>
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
              onBlur={() => onFieldBlur?.('roadWidth')}
              placeholder="e.g. 40"
              aria-invalid={Boolean(fieldErrors.roadWidth)}
              aria-describedby={describedBy('roadWidth')}
              className={`${fieldInputClass} tabular-nums ${
                fieldErrors.roadWidth ? invalidFieldClass : ''
              }`}
            />
            <FieldError id={errorId('roadWidth')} message={fieldErrors.roadWidth} />
          </div>

          <div>
            <label htmlFor={fieldId('demand-price')} className={fieldLabelClass}>
              Demand price (PKR)
            </label>
            <MoneyInput
              id={fieldId('demand-price')}
              value={form.demandPrice}
              onChange={(val) => onFieldChange('demandPrice', val)}
              onBlur={() => onFieldBlur?.('demandPrice')}
              placeholder="e.g. 9,500,000"
              hasError={Boolean(fieldErrors.demandPrice)}
              ariaDescribedBy={describedBy('demandPrice')}
            />
            <FieldError
              id={errorId('demandPrice')}
              message={fieldErrors.demandPrice}
            />
          </div>

          <div>
            <label htmlFor={fieldId('inventory-date')} className={fieldLabelClass}>
              Inventory date
            </label>
            <DatePickerField
              id={fieldId('inventory-date')}
              value={form.inventoryDate}
              onChange={(val) => onFieldChange('inventoryDate', val)}
              placeholder="Select date"
              hasError={Boolean(fieldErrors.inventoryDate)}
              ariaDescribedBy={describedBy('inventoryDate')}
            />
            <FieldError
              id={errorId('inventoryDate')}
              message={fieldErrors.inventoryDate}
            />
          </div>

          <div>
            <label htmlFor={fieldId('status')} className={fieldLabelClass}>
              Status
            </label>
            {statusReadOnly ? (
              <div className="flex min-h-[34px] flex-wrap items-center gap-2 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-3 py-2">
                <StatusBadge status={form.status} />
                <span className="text-[11px] text-[var(--pd-text-muted)]">
                  Sold is final and cannot be changed here.
                </span>
              </div>
            ) : (
              <StyledSelect
                id={fieldId('status')}
                value={form.status}
                onChange={(val) => onFieldChange('status', val)}
                options={statusSelectOptions}
                hasError={Boolean(fieldErrors.status)}
                ariaDescribedBy={describedBy('status')}
              />
            )}
            <FieldError id={errorId('status')} message={fieldErrors.status} />
          </div>
        </div>

        {showPriceNote && (
          <div className="mt-4">
            <label htmlFor={fieldId('price-note')} className={fieldLabelClass}>
              Price change note (optional)
            </label>
            <input
              id={fieldId('price-note')}
              type="text"
              value={priceNote}
              onChange={(event) => onPriceNoteChange?.(event.target.value)}
              placeholder="Recorded in price history when demand price changes"
              autoComplete="off"
              className={fieldInputClass}
            />
          </div>
        )}
      </section>

      {/* 3. Features */}
      <section className="border-t border-[var(--pd-border)] pt-5">
        <h3 className="text-xs font-semibold tracking-tight text-[var(--pd-text-primary)]">
          Features
        </h3>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PRESET_PLOT_FEATURES.map((feature) => {
            const selected = form.categories.some(
              (c) => c.toLowerCase() === feature.toLowerCase()
            );
            return (
              <button
                key={feature}
                type="button"
                onClick={() => toggleFeature(feature)}
                aria-pressed={selected}
                className={`rounded-[var(--pd-radius-lg)] border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                  selected
                    ? 'border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary)] text-[var(--pd-text-on-hero)]'
                    : 'border-[var(--pd-border)] bg-[var(--pd-bg-surface)] text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]'
                }`}
              >
                {feature}
              </button>
            );
          })}

          {customCategories.map((cat) => (
            <span
              key={cat}
              className="inline-flex items-center gap-1 rounded-[var(--pd-radius-lg)] border border-[var(--pd-accent-primary)] bg-[var(--pd-accent-primary)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-on-hero)]"
            >
              <span>{cat}</span>
              <button
                type="button"
                onClick={() => onRemoveCategory(cat)}
                aria-label={`Remove ${cat}`}
                className="rounded-full p-0.5 hover:bg-black/15"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            id={fieldId('category-input')}
            type="text"
            value={categoryDraft}
            onChange={(event) => onCategoryDraftChange?.(event.target.value)}
            onKeyDown={onCategoryKeyDown}
            placeholder="Add custom feature and press Enter"
            autoComplete="off"
            className={fieldInputClass}
          />
          <button
            type="button"
            onClick={() => onAddCategory(categoryDraft)}
            disabled={!categoryDraft.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs font-medium text-[var(--pd-text-primary)] transition hover:bg-[var(--pd-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </section>

      {/* 4. Collapsed Notes */}
      <section className="border-t border-[var(--pd-border)] pt-4">
        <button
          type="button"
          onClick={() => setNotesOpen((v) => !v)}
          aria-expanded={notesOpen}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pd-text-secondary)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] rounded-[var(--pd-radius-sm)]"
        >
          {notesOpen ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Add notes</span>
        </button>

        {notesOpen && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={fieldId('description')} className={fieldLabelClass}>
                Description
              </label>
              <textarea
                id={fieldId('description')}
                rows={2}
                value={form.description}
                onChange={(event) => onFieldChange('description', event.target.value)}
                placeholder="Optional property description"
                className={`${fieldInputClass} resize-y`}
              />
              <FieldError
                id={errorId('description')}
                message={fieldErrors.description}
              />
            </div>
            <div>
              <label htmlFor={fieldId('seller-notes')} className={fieldLabelClass}>
                Seller notes
              </label>
              <textarea
                id={fieldId('seller-notes')}
                rows={2}
                value={form.sellerNotes}
                onChange={(event) => onFieldChange('sellerNotes', event.target.value)}
                placeholder="Optional internal notes"
                className={`${fieldInputClass} resize-y`}
              />
              <FieldError
                id={errorId('sellerNotes')}
                message={fieldErrors.sellerNotes}
              />
            </div>
          </div>
        )}
      </section>

      {/* Live Summary Strip */}
      {showLiveSummary && (
        <div
          role="status"
          className="rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--pd-text-primary)] tabular-nums"
        >
          {sizeNum} Marla · {formatPKRCompact(priceNum)}
          {perMarlaText ? ` · ${perMarlaText}` : ''}
        </div>
      )}
    </div>
  );
}
