/**
 * Plot option sets mirrored from the backend Plot schema.
 * Keep these in sync with backend/models/Plot.js.
 */
export const PLOT_STATUSES = ['Available', 'Reserved', 'Sold', 'Unavailable'];

export const AREA_TYPES = [
  'Possession Area',
  'Cutting Area',
  'Non Cutting Area',
];

/**
 * Statuses that can be chosen without recording a sale. Marking a plot as Sold
 * goes through the dedicated status workflow with soldPrice/soldAt.
 */
export const NON_SOLD_STATUSES = ['Available', 'Reserved', 'Unavailable'];

/**
 * Sold is intentionally excluded from manual creation. Marking a plot as Sold
 * requires a sale price and writes sale history, which is handled from the
 * plot details page.
 */
export const ADD_PLOT_STATUSES = NON_SOLD_STATUSES;

/**
 * Fields the backend explicitly allows in the `sortBy` query parameter.
 */
export const SORTABLE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'demandPrice',
  'sizeMarla',
  'plotNumber',
  'roadWidth',
  'inventoryDate',
  'soldPrice',
  'soldAt',
]);

export const DEFAULT_SORT_BY = 'createdAt';
export const DEFAULT_SORT_ORDER = 'desc';
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
export const DEFAULT_PAGE_SIZE = 10;

export const PLOT_QUERY_DEFAULTS = {
  search: '',
  projectId: '',
  block: '',
  sector: '',
  sizeMarla: '',
  areaType: '',
  category: '',
  roadWidth: '',
  minPrice: '',
  maxPrice: '',
  status: '',
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
  sortBy: DEFAULT_SORT_BY,
  sortOrder: DEFAULT_SORT_ORDER,
};

/**
 * Maps UI filter keys to concise URL parameter names.
 */
export const FILTER_PARAM_MAP = {
  projectId: 'project',
  sizeMarla: 'size',
};
