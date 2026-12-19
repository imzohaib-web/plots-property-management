const ONE_CRORE = 10_000_000;
const ONE_LAKH = 100_000;

/**
 * Formats a numeric value as standard PKR currency (e.g., "PKR 1,250,000").
 *
 * @param {number|null|undefined} amount
 * @returns {string}
 */
export function formatPKR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return 'PKR 0';
  }
  return `PKR ${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(numeric))}`;
}

/**
 * Formats large PKR amounts using Pakistani Lakh/Crore notation for KPI cards.
 *
 * @param {number|null|undefined} amount
 * @returns {string}
 */
export function formatPKRCompact(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric === 0) {
    return 'PKR 0';
  }

  const abs = Math.abs(numeric);
  const sign = numeric < 0 ? '-' : '';

  if (abs >= ONE_CRORE) {
    const crores = abs / ONE_CRORE;
    const formatted = Number.isInteger(crores) ? crores.toFixed(0) : crores.toFixed(2).replace(/\.?0+$/, '');
    return `${sign}PKR ${formatted} Cr`;
  }

  if (abs >= ONE_LAKH) {
    const lakhs = abs / ONE_LAKH;
    const formatted = Number.isInteger(lakhs) ? lakhs.toFixed(0) : lakhs.toFixed(2).replace(/\.?0+$/, '');
    return `${sign}PKR ${formatted} Lakh`;
  }

  return formatPKR(numeric);
}

/**
 * Formats PKR amounts concisely for chart Y/X axis ticks.
 *
 * @param {number|null|undefined} amount
 * @returns {string}
 */
export function formatChartAxisPKR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric) || numeric === 0) {
    return '0';
  }

  const abs = Math.abs(numeric);
  const sign = numeric < 0 ? '-' : '';

  if (abs >= ONE_CRORE) {
    const val = (abs / ONE_CRORE).toFixed(1).replace(/\.0$/, '');
    return `${sign}${val} Cr`;
  }

  if (abs >= ONE_LAKH) {
    const val = (abs / ONE_LAKH).toFixed(1).replace(/\.0$/, '');
    return `${sign}${val} L`;
  }

  if (abs >= 1_000) {
    const val = (abs / 1_000).toFixed(0);
    return `${sign}${val}K`;
  }

  return `${sign}${Math.round(abs)}`;
}

/**
 * Formats plain integer counts with thousands separators.
 *
 * @param {number|null|undefined} value
 * @returns {string}
 */
export function formatNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return '0';
  }
  return new Intl.NumberFormat('en-US').format(numeric);
}

/**
 * Formats an ISO date string or Date into a readable business date.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats an ISO timestamp into a concise relative label or short date.
 *
 * @param {string|Date|null|undefined} dateInput
 * @returns {string}
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;

  return formatDate(date);
}
