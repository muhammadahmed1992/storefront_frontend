/**
 * Display helpers for marketing lifecycle status from the API.
 */

const CAMPAIGN_STATUS_LABELS = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  active: 'Active',
  expired: 'Expired',
  deleted: 'Deleted',
};

const CAMPAIGN_STATUS_BADGE_CLASSES = {
  draft: 'badge-neutral',
  scheduled: 'badge-blue',
  active: 'badge-green',
  expired: 'badge-neutral',
  deleted: 'badge-red',
};

const PROMO_STATUS_LABELS = {
  inactive: 'Inactive',
  scheduled: 'Scheduled',
  active: 'Active',
  expired: 'Expired',
  exhausted: 'Used Up',
  deleted: 'Deleted',
};

const PROMO_STATUS_BADGE_CLASSES = {
  inactive: 'badge-orange',
  scheduled: 'badge-blue',
  active: 'badge-green',
  expired: 'badge-neutral',
  exhausted: 'badge-neutral',
  deleted: 'badge-red',
};

export const MARKETING_STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'deleted', label: 'Deleted' },
  { value: 'all', label: 'All' },
];

export function campaignStatusLabel(status) {
  return CAMPAIGN_STATUS_LABELS[status] || status || 'Unknown';
}

export function campaignStatusBadgeClass(status) {
  return CAMPAIGN_STATUS_BADGE_CLASSES[status] || 'badge-neutral';
}

export function promoStatusLabel(status) {
  return PROMO_STATUS_LABELS[status] || status || 'Unknown';
}

export function promoStatusBadgeClass(status) {
  return PROMO_STATUS_BADGE_CLASSES[status] || 'badge-neutral';
}

export function isMarketingArchived(record) {
  return record?.status === 'deleted';
}
