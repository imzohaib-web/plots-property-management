import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
} from 'lucide-react';
import { formatPKRCompact } from '../../utils/formatters';

export const fieldLabelClass =
  'mb-1.5 block text-xs font-medium text-[var(--pd-text-primary)]';

export const fieldInputClass =
  'w-full rounded-[var(--pd-radius-lg)] border border-[var(--pd-border-strong)] bg-[var(--pd-bg-surface)] px-3 py-2 text-xs text-[var(--pd-text-primary)] transition placeholder:text-[var(--pd-text-muted)] focus:border-[var(--pd-accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--pd-focus-ring)]/20 disabled:cursor-not-allowed disabled:bg-[var(--pd-bg-subtle)] disabled:text-[var(--pd-text-muted)]';

export const invalidFieldClass =
  'border-[var(--pd-negative)] focus:border-[var(--pd-negative)] focus:ring-[var(--pd-negative)]/20';

/**
 * Styled dropdown replacement for native <select>.
 */
export function StyledSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  hasError = false,
  ariaDescribedBy,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={hasError}
        aria-describedby={ariaDescribedBy}
        className={`${fieldInputClass} flex items-center justify-between gap-2 text-left ${
          hasError ? invalidFieldClass : ''
        }`}
      >
        <span
          className={
            selectedOption
              ? 'truncate text-[var(--pd-text-primary)]'
              : 'truncate text-[var(--pd-text-muted)]'
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--pd-text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 z-40 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-1 shadow-md"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    isSelected
                      ? 'bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)]'
                      : 'text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-canvas)]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Searchable combobox supporting existing options, optional free-text creation
 * with normalization, and optional secondary/new actions.
 */
export function StyledCombobox({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select or type...',
  allowCustom = false,
  normalizeCustom,
  secondaryOption = null,
  onNewOptionClick = null,
  newOptionLabel = '+ New',
  disabled = false,
  hasError = false,
  ariaDescribedBy,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  const selectedLabel = useMemo(() => {
    const found = options.find((opt) => opt.value === value);
    if (found) return found.label;
    if (allowCustom && value) return value;
    if (secondaryOption && value === secondaryOption.value) {
      return secondaryOption.label;
    }
    return '';
  }, [options, value, allowCustom, secondaryOption]);

  useEffect(() => {
    if (!open) {
      setQuery(selectedLabel);
    }
  }, [open, selectedLabel]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        if (allowCustom) {
          const normalized = normalizeCustom
            ? normalizeCustom(query)
            : query.trim();
          if (normalized !== value) {
            onChange(normalized);
          }
        }
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, allowCustom, normalizeCustom, query, value, onChange]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term || term === selectedLabel.toLowerCase()) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(term));
  }, [options, query, selectedLabel]);

  const commitCustom = () => {
    if (!allowCustom) return;
    const normalized = normalizeCustom ? normalizeCustom(query) : query.trim();
    onChange(normalized);
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-invalid={hasError}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          value={open ? query : selectedLabel}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            setQuery(allowCustom ? selectedLabel : '');
            setOpen(true);
          }}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            if (!open) setOpen(true);
            if (allowCustom) {
              onChange(next);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && open) {
              event.preventDefault();
              if (filtered.length > 0 && !allowCustom) {
                onChange(filtered[0].value);
                setOpen(false);
              } else if (allowCustom) {
                commitCustom();
              }
            }
          }}
          className={`${fieldInputClass} pr-8 ${hasError ? invalidFieldClass : ''}`}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle options"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--pd-text-muted)] hover:text-[var(--pd-text-primary)]"
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 z-40 mt-1 max-h-56 w-full overflow-y-auto rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-1 shadow-md"
        >
          {filtered.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    isSelected
                      ? 'bg-[var(--pd-accent-primary-tint)] font-semibold text-[var(--pd-accent-primary)]'
                      : 'text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-canvas)]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              </li>
            );
          })}

          {allowCustom &&
            query.trim() !== '' &&
            !options.some(
              (o) => o.label.toLowerCase() === query.trim().toLowerCase()
            ) && (
              <li>
                <button
                  type="button"
                  onClick={commitCustom}
                  className="flex w-full items-center gap-1.5 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--pd-accent-primary)] hover:bg-[var(--pd-accent-primary-tint)]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Use &ldquo;{normalizeCustom ? normalizeCustom(query) : query.trim()}&rdquo;
                  </span>
                </button>
              </li>
            )}

          {filtered.length === 0 && !allowCustom && (
            <li className="px-2.5 py-2 text-xs text-[var(--pd-text-muted)]">
              No matching options
            </li>
          )}

          {(onNewOptionClick || secondaryOption) && (
            <li className="mt-1 border-t border-[var(--pd-border)] pt-1 space-y-0.5">
              {onNewOptionClick && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNewOptionClick();
                  }}
                  className="flex w-full items-center gap-1.5 rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--pd-accent-primary)] hover:bg-[var(--pd-accent-primary-tint)]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{newOptionLabel}</span>
                </button>
              )}
              {secondaryOption && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(secondaryOption.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[var(--pd-radius-sm)] px-2.5 py-1.5 text-left text-xs text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-canvas)] ${
                    value === secondaryOption.value ? 'font-semibold text-[var(--pd-text-primary)]' : ''
                  }`}
                >
                  <span>{secondaryOption.label}</span>
                  {value === secondaryOption.value && (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              )}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function getTodayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
}

function parseISO(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateDisplay(iso) {
  const date = parseISO(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Styled popover calendar date picker (replaces native <input type="date">).
 */
export function DatePickerField({
  id,
  value = '',
  onChange,
  placeholder = 'Select date',
  disabled = false,
  hasError = false,
  clearable = true,
  ariaDescribedBy,
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = parseISO(value) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      cells.push({ day, iso });
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  return (
    <div className="relative" ref={containerRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={hasError}
        aria-describedby={ariaDescribedBy}
        className={`${fieldInputClass} flex items-center justify-between gap-2 text-left tabular-nums ${
          hasError ? invalidFieldClass : ''
        }`}
      >
        <span
          className={
            value
              ? 'truncate text-[var(--pd-text-primary)]'
              : 'truncate text-[var(--pd-text-muted)]'
          }
        >
          {value ? formatDateDisplay(value) : placeholder}
        </span>
        <Calendar
          className="h-3.5 w-3.5 shrink-0 text-[var(--pd-text-muted)]"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 z-40 mt-1.5 w-64 rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setViewMonth(
                  new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1)
                )
              }
              aria-label="Previous month"
              className="rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-semibold text-[var(--pd-text-primary)]">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() =>
                setViewMonth(
                  new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1)
                )
              }
              aria-label="Next month"
              className="rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-[var(--pd-text-muted)]">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />;
              const selected = cell.iso === value;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  aria-label={formatDateDisplay(cell.iso)}
                  aria-pressed={selected}
                  className={`h-7 rounded-[var(--pd-radius-sm)] text-xs tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    selected
                      ? 'bg-[var(--pd-accent-primary)] font-semibold text-[var(--pd-text-on-hero)]'
                      : 'text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-subtle)]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--pd-border)] pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onChange(getTodayISO());
                setOpen(false);
              }}
              className="font-medium text-[var(--pd-accent-primary)] hover:underline"
            >
              Today
            </button>
            {clearable && value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[var(--pd-text-muted)] hover:text-[var(--pd-text-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function formatWithCommas(rawNumeric) {
  if (rawNumeric === '' || rawNumeric === null || rawNumeric === undefined) {
    return '';
  }
  const str = String(rawNumeric);
  const [intPart, decPart] = str.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

/**
 * Money input that formats with thousands separators while typing, stores raw
 * numeric strings, and displays a live Lakh/Crore readout.
 */
export function MoneyInput({
  id,
  value = '',
  onChange,
  onBlur,
  placeholder = 'e.g. 9,500,000',
  disabled = false,
  hasError = false,
  ariaDescribedBy,
  allowDecimal = false,
  variant = 'default',
  autofocus = false,
}) {
  const displayValue = formatWithCommas(value);
  const numeric = Number(value);
  const humanReadout =
    value !== '' && Number.isFinite(numeric) && numeric > 0
      ? formatPKRCompact(numeric)
      : null;

  const handleChange = (event) => {
    const raw = event.target.value.replace(/,/g, '');
    if (raw === '') {
      onChange('');
      return;
    }
    const regex = allowDecimal ? /^\d*\.?\d{0,2}$/ : /^\d*$/;
    if (regex.test(raw)) {
      onChange(raw);
    }
  };

  if (variant === 'hero') {
    return (
      <div className="rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <span className="text-base font-medium text-[var(--pd-text-muted)]">
              PKR
            </span>
            <input
              id={id}
              data-autofocus={autofocus ? true : undefined}
              type="text"
              inputMode={allowDecimal ? 'decimal' : 'numeric'}
              disabled={disabled}
              value={displayValue}
              onChange={handleChange}
              onBlur={onBlur}
              placeholder={placeholder}
              autoComplete="off"
              aria-invalid={hasError}
              aria-describedby={ariaDescribedBy}
              className={`font-display w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight text-[var(--pd-text-primary)] placeholder:text-[var(--pd-text-muted)]/60 focus:outline-none tabular-nums ${
                hasError ? 'text-[var(--pd-negative)]' : ''
              }`}
            />
          </div>
          {humanReadout && (
            <span className="shrink-0 rounded-full border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-accent-primary)] tabular-nums">
              {humanReadout}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="relative flex items-center gap-2">
        <input
          id={id}
          data-autofocus={autofocus ? true : undefined}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          disabled={disabled}
          value={displayValue}
          onChange={handleChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete="off"
          aria-invalid={hasError}
          aria-describedby={ariaDescribedBy}
          className={`${fieldInputClass} tabular-nums ${
            hasError ? invalidFieldClass : ''
          }`}
        />
        {humanReadout && (
          <span className="shrink-0 text-[11px] font-medium text-[var(--pd-accent-primary)] tabular-nums">
            {humanReadout}
          </span>
        )}
      </div>
    </div>
  );
}
