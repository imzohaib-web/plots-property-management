import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseISODate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplayShort(iso) {
  const date = parseISODate(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function getPresetRanges(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toISODate(today);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const last30Start = new Date(today);
  last30Start.setDate(today.getDate() - 29);
  const yearStart = new Date(today.getFullYear(), 0, 1);

  return [
    { id: 'all', label: 'All time', startDate: '', endDate: '' },
    {
      id: 'this_month',
      label: 'This month',
      startDate: toISODate(monthStart),
      endDate: todayIso,
    },
    {
      id: 'last_30',
      label: 'Last 30 days',
      startDate: toISODate(last30Start),
      endDate: todayIso,
    },
    {
      id: 'this_year',
      label: 'This year',
      startDate: toISODate(yearStart),
      endDate: todayIso,
    },
  ];
}

export function getActivePeriodLabel(startDate, endDate) {
  if (!startDate && !endDate) return 'All time';
  const presets = getPresetRanges();
  const matched = presets.find(
    (p) => p.startDate === startDate && p.endDate === endDate
  );
  if (matched) return matched.label;
  if (startDate && endDate) {
    return `${formatDisplayShort(startDate)} – ${formatDisplayShort(endDate)}`;
  }
  if (startDate) return `From ${formatDisplayShort(startDate)}`;
  return `Through ${formatDisplayShort(endDate)}`;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function PeriodControl({ startDate = '', endDate = '', onChange }) {
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = parseISODate(startDate) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const containerRef = useRef(null);

  const presets = useMemo(() => getPresetRanges(), []);
  const activePreset = presets.find(
    (p) => p.startDate === startDate && p.endDate === endDate
  );
  const buttonLabel = getActivePeriodLabel(startDate, endDate);

  useEffect(() => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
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
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      cells.push({ day, iso: toISODate(date) });
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  const handleDayClick = (iso) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(iso);
      setDraftEnd('');
      return;
    }
    if (iso < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(iso);
    } else {
      setDraftEnd(iso);
    }
  };

  const applyCustomRange = () => {
    onChange({ startDate: draftStart, endDate: draftEnd || draftStart });
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-[var(--pd-radius-lg)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pd-text-primary)] transition hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
      >
        <Calendar
          className="h-3.5 w-3.5 text-[var(--pd-text-muted)]"
          aria-hidden="true"
        />
        <span>{buttonLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--pd-text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Select reporting period"
          className="absolute left-0 z-40 mt-1.5 w-72 rounded-[var(--pd-radius-xl)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] p-3 shadow-[var(--pd-shadow-subtle)] sm:w-80"
        >
          {/* Presets */}
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((preset) => {
              const isSelected = activePreset?.id === preset.id && !showCustom;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setShowCustom(false);
                    onChange({
                      startDate: preset.startDate,
                      endDate: preset.endDate,
                    });
                    setOpen(false);
                  }}
                  className={`rounded-[var(--pd-radius-md)] px-2.5 py-1.5 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                    isSelected
                      ? 'bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
                      : 'text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-canvas)] hover:text-[var(--pd-text-primary)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2 border-t border-[var(--pd-border)] pt-2">
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              aria-expanded={showCustom}
              className={`flex w-full items-center justify-between rounded-[var(--pd-radius-md)] px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                showCustom || (!activePreset && (startDate || endDate))
                  ? 'bg-[var(--pd-accent-primary-tint)] text-[var(--pd-accent-primary)]'
                  : 'text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-canvas)]'
              }`}
            >
              <span>Custom range</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showCustom ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {showCustom && (
            <div className="mt-3 space-y-3 border-t border-[var(--pd-border)] pt-3">
              {/* Month Header */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setViewMonth(
                      new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Previous month"
                  className="rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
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
                  className="rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-secondary)] hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-[var(--pd-text-muted)]">
                {WEEKDAYS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell) {
                    return <span key={`empty-${idx}`} />;
                  }
                  const isStart = cell.iso === draftStart;
                  const isEnd = cell.iso === draftEnd;
                  const inRange =
                    draftStart &&
                    draftEnd &&
                    cell.iso > draftStart &&
                    cell.iso < draftEnd;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => handleDayClick(cell.iso)}
                      aria-label={formatDisplayShort(cell.iso)}
                      aria-pressed={isStart || isEnd}
                      className={`h-7 rounded-[var(--pd-radius-sm)] text-xs tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)] ${
                        isStart || isEnd
                          ? 'bg-[var(--pd-accent-primary)] font-semibold text-[var(--pd-text-on-hero)]'
                          : inRange
                            ? 'bg-[var(--pd-accent-primary-tint)] font-medium text-[var(--pd-accent-primary)]'
                            : 'text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-subtle)]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>

              {/* Selected range summary + Apply */}
              <div className="flex items-center justify-between gap-2 border-t border-[var(--pd-border)] pt-2.5 text-[11px]">
                <span className="truncate text-[var(--pd-text-muted)] tabular-nums">
                  {draftStart
                    ? `${formatDisplayShort(draftStart)}${
                        draftEnd ? ` – ${formatDisplayShort(draftEnd)}` : ''
                      }`
                    : 'Select start & end'}
                </span>
                <div className="flex items-center gap-1.5">
                  {(draftStart || draftEnd) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftStart('');
                        setDraftEnd('');
                        onChange({ startDate: '', endDate: '' });
                        setOpen(false);
                      }}
                      aria-label="Clear custom range"
                      className="rounded-[var(--pd-radius-sm)] p-1 text-[var(--pd-text-muted)] hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!draftStart}
                    onClick={applyCustomRange}
                    className="rounded-[var(--pd-radius-md)] bg-[var(--pd-accent-primary)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-on-hero)] transition hover:bg-[var(--pd-accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
