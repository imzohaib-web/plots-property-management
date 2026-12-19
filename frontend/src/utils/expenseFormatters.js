/**
 * Formats an expense calendar date using UTC so date-only values stored at
 * UTC midnight never shift to the previous day in negative-offset timezones.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function formatExpenseDate(dateInput) {
  if (!dateInput) return 'Not specified';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Formats a full timestamp (createdAt / updatedAt) in the local timezone.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function formatExpenseTimestamp(dateInput) {
  if (!dateInput) return 'Not specified';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Returns trimmed optional text or the standard "Not specified" fallback.
 *
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function formatOptionalText(value) {
  if (value === null || value === undefined) return 'Not specified';
  const trimmed = String(value).trim();
  return trimmed || 'Not specified';
}

/**
 * Converts a stored expense date into a `YYYY-MM-DD` form input value.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function toExpenseDateInput(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/**
 * Indicates whether an optional field has meaningful content.
 *
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export function hasOptionalText(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}
