/**
 * Display helpers for tenant lifecycle status returned by the API.
 * Status is computed server-side — do not derive lifecycle from is_active/deleted_at here.
 */

const STATUS_LABELS = {
  active: 'Active',
  suspended: 'Suspended',
  deleted: 'Deleted',
};

const STATUS_BADGE_CLASSES = {
  active: 'badge-green',
  suspended: 'badge-orange',
  deleted: 'badge-red',
};

export function tenantStatusLabel(status) {
  return STATUS_LABELS[status] || status || 'Unknown';
}

export function tenantStatusBadgeClass(status) {
  return STATUS_BADGE_CLASSES[status] || 'badge-neutral';
}

export const TENANT_STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'deleted', label: 'Deleted' },
  { value: 'all', label: 'All' },
];
