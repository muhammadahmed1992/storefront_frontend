/**
 * Display helpers for catalog lifecycle status from the API.
 * Status is computed server-side — do not derive from is_active/deleted_at here.
 */

const STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
  deleted: 'Deleted',
};

const STATUS_BADGE_CLASSES = {
  active: 'badge-green',
  inactive: 'badge-orange',
  deleted: 'badge-red',
};

export function catalogStatusLabel(status) {
  return STATUS_LABELS[status] || status || 'Unknown';
}

export function catalogStatusBadgeClass(status) {
  return STATUS_BADGE_CLASSES[status] || 'badge-neutral';
}

export const CATALOG_STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'deleted', label: 'Deleted' },
  { value: 'all', label: 'All' },
];

/** Categories and brands only expose active/deleted in admin UI. */
export const CATALOG_BINARY_STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'deleted', label: 'Deleted' },
  { value: 'all', label: 'All' },
];

export function isCatalogArchived(record) {
  return record?.status === 'deleted';
}
