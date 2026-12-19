import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible modal shell:
 * - Desktop: centered dialog (~640px max-width) with scrollable body and sticky footer
 * - Mobile: full-height bottom sheet
 * - Dirty-form guard ("Discard changes?") on Esc, backdrop, or close
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'max-w-[640px]',
  isDirty = false,
  errorTrigger = 0,
}) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const isDirtyRef = useRef(isDirty);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    isDirtyRef.current = isDirty;
    if (!isDirty) {
      setConfirmDiscard(false);
    }
  }, [isDirty]);

  useEffect(() => {
    if (!open) {
      setConfirmDiscard(false);
    }
  }, [open]);

  const requestClose = () => {
    if (isDirtyRef.current) {
      setConfirmDiscard(true);
      return;
    }
    onCloseRef.current();
  };

  useEffect(() => {
    if (!open || !errorTrigger) return;
    const firstInvalid = panelRef.current?.querySelector('[aria-invalid="true"]');
    if (firstInvalid instanceof HTMLElement) {
      firstInvalid.focus();
      firstInvalid.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [open, errorTrigger]);

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;

    const getFocusableElements = () => {
      if (!panelRef.current) return [];
      return Array.from(
        panelRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true');
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (confirmDiscard) {
          setConfirmDiscard(false);
          return;
        }
        requestClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const focusInsidePanel = panelRef.current?.contains(active);

      if (event.shiftKey) {
        if (!focusInsidePanel || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!focusInsidePanel || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      const target =
        panelRef.current?.querySelector('[data-autofocus]') ||
        panelRef.current?.querySelector(
          'input:not([disabled]), textarea:not([disabled])'
        ) ||
        panelRef.current?.querySelector('button:not([disabled])') ||
        panelRef.current;
      target?.focus();
    }, 0);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      clearTimeout(focusTimer);
      if (
        previouslyFocused instanceof HTMLElement &&
        document.contains(previouslyFocused)
      ) {
        previouslyFocused.focus();
      }
    };
  }, [open, confirmDiscard]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[1px] sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`flex h-[100dvh] w-full flex-col bg-[var(--pd-bg-surface)] outline-none sm:h-auto sm:max-h-[90vh] ${size} rounded-none border-0 sm:rounded-[var(--pd-radius-xl)] sm:border sm:border-[var(--pd-border)] sm:shadow-lg`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--pd-border)] px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold tracking-tight text-[var(--pd-text-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-0.5 truncate text-xs text-[var(--pd-text-secondary)]"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="rounded-[var(--pd-radius-md)] p-1.5 text-[var(--pd-text-muted)] transition hover:bg-[var(--pd-bg-subtle)] hover:text-[var(--pd-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>

        {/* Dirty Discard Guard */}
        {confirmDiscard && (
          <div
            role="alertdialog"
            aria-label="Discard unsaved changes"
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--pd-warning-border)] bg-[var(--pd-warning-bg)] px-5 py-2.5 text-xs"
          >
            <span className="font-medium text-[var(--pd-warning-text)]">
              Discard changes?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-[var(--pd-radius-md)] border border-[var(--pd-border)] bg-[var(--pd-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--pd-text-primary)] hover:bg-[var(--pd-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose();
                }}
                className="rounded-[var(--pd-radius-md)] bg-[var(--pd-negative)] px-2.5 py-1 text-xs font-semibold text-[var(--pd-text-on-hero)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-focus-ring)]"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {/* Sticky Footer */}
        {footer && (
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[var(--pd-border)] bg-[var(--pd-bg-canvas)] px-5 py-3 sm:flex-row sm:items-center sm:justify-end sm:rounded-b-[var(--pd-radius-xl)]">
            {typeof footer === 'function' ? footer(requestClose) : footer}
          </div>
        )}
      </div>
    </div>
  );
}
