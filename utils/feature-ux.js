/**
 * Storefront UX helpers for runtime feature-flag changes.
 * Backend enforcement is unchanged — this module only shapes customer-facing feedback.
 */
import { navigate } from './routing/navigation.js';
import { FEATURES } from './features.js';

const CAMPAIGN_REDIRECT_MS = 1000;

let campaignRedirectTimer = null;
let toastHostReady = null;

function ensureToastHost() {
  if (customElements.get('toast-notification') && document.querySelector('toast-notification')) {
    return Promise.resolve();
  }
  if (!toastHostReady) {
    toastHostReady = import('../components/toast-notification.js').then(() => {
      if (!document.querySelector('toast-notification')) {
        document.body.appendChild(document.createElement('toast-notification'));
      }
    });
  }
  return toastHostReady;
}

export function showStorefrontToast(message, type = 'info', duration = 3500) {
  ensureToastHost().then(() => {
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message, type, duration },
    }));
  });
}

/** Toast then redirect to product listing when campaigns are no longer available. */
export function redirectCampaignUnavailable() {
  if (campaignRedirectTimer) return;

  showStorefrontToast('This campaign is no longer available.', 'info', 4000);

  campaignRedirectTimer = setTimeout(() => {
    campaignRedirectTimer = null;
    navigate('products');
  }, CAMPAIGN_REDIRECT_MS);
}

export function featureFlagsChanged(previous = [], current = []) {
  const prev = new Set(previous);
  const curr = new Set(current);
  if (prev.size !== curr.size) return true;
  for (const slug of prev) {
    if (!curr.has(slug)) return true;
  }
  for (const slug of curr) {
    if (!prev.has(slug)) return true;
  }
  return false;
}

export function wasFeatureDisabled(previous, current, slug) {
  return previous.includes(slug) && !current.includes(slug);
}

export function wasPricingFeatureDisabled(previous, current) {
  return (
    wasFeatureDisabled(previous, current, FEATURES.CAMPAIGNS)
    || wasFeatureDisabled(previous, current, FEATURES.PROMOTIONS)
    || wasFeatureDisabled(previous, current, FEATURES.DISCOUNTS)
  );
}

/** Views that should rerender immediately when feature flags change (no redirect). */
export const FEATURE_RERENDER_VIEWS = [
  'home',
  'products',
  'product',
  'categories',
  'brands',
  'cart',
];
