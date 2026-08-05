/**
 * Client-side page SEO updates during SPA navigation.
 * SSR sets title + meta description in the shell; this keeps them in sync on CSR navigations.
 */

function ensureMetaDescription() {
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    document.head.appendChild(meta);
  }
  return meta;
}

/**
 * @param {{ title?: string, description?: string }} options
 */
export function updatePageSeo({ title, description } = {}) {
  if (title) {
    document.title = title;
  }
  if (description !== undefined) {
    ensureMetaDescription().setAttribute('content', description || '');
  }
}

export function truncateMetaDescription(text, maxLength = 160) {
  const normalized = String(text || '').trim().replace(/\s+/g, ' ');
  if (!normalized) return '';
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trim()}…`;
}

export function productMetaDescription(product) {
  const fromDescription = truncateMetaDescription(product?.description);
  if (fromDescription) return fromDescription;
  const name = String(product?.name || '').trim();
  return name ? `Shop ${name} at StoreFront.` : '';
}

export function listingMetaDescription(title) {
  const label = String(title || '').trim();
  return label
    ? `Browse ${label} — discover products at StoreFront.`
    : 'Browse our product catalog at StoreFront.';
}

export function campaignMetaDescription(campaign) {
  const fromDescription = truncateMetaDescription(campaign?.description);
  if (fromDescription) return fromDescription;
  const title = String(campaign?.title || '').trim();
  return title ? `${title} — limited-time offers at StoreFront.` : '';
}

export function staticPageMetaDescription(pageLabel) {
  const label = String(pageLabel || '').trim();
  return label ? `${label} — StoreFront.` : 'StoreFront.';
}
