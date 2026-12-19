import { formatPKR, formatPKRCompact } from './formatters';

/**
 * Returns the populated project name or a safe fallback for unassigned plots.
 *
 * @param {object|string|null|undefined} projectId
 * @returns {string}
 */
export function getProjectName(projectId) {
  if (projectId && typeof projectId === 'object' && projectId.name) {
    return projectId.name;
  }
  return 'Unspecified';
}

/**
 * Formats optional text values consistently across the inventory UI.
 *
 * @param {string|null|undefined} value
 * @returns {string}
 */
export function displayText(value) {
  if (value === null || value === undefined) return 'Unspecified';
  const trimmed = String(value).trim();
  return trimmed === '' ? 'Unspecified' : trimmed;
}

/**
 * @param {number|string|null|undefined} sizeMarla
 * @returns {string}
 */
export function formatMarla(sizeMarla) {
  if (sizeMarla === null || sizeMarla === undefined || sizeMarla === '') {
    return 'Unspecified';
  }
  const numeric = Number(sizeMarla);
  if (!Number.isFinite(numeric)) return 'Unspecified';
  return `${numeric} Marla`;
}

/**
 * @param {number|string|null|undefined} roadWidth
 * @returns {string}
 */
export function formatRoadWidth(roadWidth) {
  if (roadWidth === null || roadWidth === undefined || roadWidth === '') {
    return 'Unspecified';
  }
  const numeric = Number(roadWidth);
  if (!Number.isFinite(numeric)) return 'Unspecified';
  return `${numeric} ft`;
}

/**
 * Returns a compact Lakh/Crore-friendly PKR label, or null when no price exists.
 *
 * @param {number|string|null|undefined} amount
 * @returns {string|null}
 */
export function formatPriceCompact(amount) {
  if (amount === null || amount === undefined || amount === '') return null;
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return null;
  return formatPKRCompact(numeric);
}

/**
 * Returns an exact comma-separated PKR label, or null when no price exists.
 *
 * @param {number|string|null|undefined} amount
 * @returns {string|null}
 */
export function formatPriceExact(amount) {
  if (amount === null || amount === undefined || amount === '') return null;
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return null;
  return formatPKR(numeric);
}

/**
 * Formats an ISO date or Date as a readable date and time, returning
 * "Not specified" when no valid timestamp is stored.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function formatDateTime(dateInput) {
  if (!dateInput) return 'Not specified';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Not specified';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Computes and formats price per marla from demandPrice and sizeMarla.
 *
 * @param {number|string|null|undefined} amount
 * @param {number|string|null|undefined} sizeMarla
 * @returns {string|null}
 */
export function formatPricePerMarla(amount, sizeMarla) {
  const price = Number(amount);
  const size = Number(sizeMarla);
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(size) || size <= 0) {
    return null;
  }
  return `${formatPKRCompact(price / size)} / marla`;
}

/**
 * Returns true if a plot is missing project, block, or demand price.
 *
 * @param {object|null|undefined} plot
 * @returns {boolean}
 */
export function isPlotIncomplete(plot) {
  if (!plot) return false;
  const hasProject = Boolean(
    plot.projectId &&
      (typeof plot.projectId === 'string' || plot.projectId._id || plot.projectId.name)
  );
  const hasBlock = Boolean(plot.block && String(plot.block).trim() !== '');
  const hasPrice =
    plot.demandPrice !== null &&
    plot.demandPrice !== undefined &&
    plot.demandPrice !== '' &&
    Number.isFinite(Number(plot.demandPrice)) &&
    Number(plot.demandPrice) > 0;
  return !hasProject || !hasBlock || !hasPrice;
}
