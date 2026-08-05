/**
 * Client-side page SEO updates during SPA navigation.
 * SSR sets title + meta description in the shell; this keeps them in sync on CSR navigations.
 */
import { buildCanonicalProductPath } from '../../storefront_shared/routes/product-routes.js';
import { resolveBrandSlug } from './product-route.js';

function ensureMetaDescription() {
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    document.head.appendChild(meta);
  }
  return meta;
}

function ensureCanonicalLink() {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  return link;
}

function ensureOgMeta(property) {
  let meta = document.querySelector(`meta[property="${property}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('property', property);
    document.head.appendChild(meta);
  }
  return meta;
}

function ensureJsonLdScript() {
  let script = document.querySelector('script[data-storefront-jsonld="product"]');
  if (!script) {
    script = document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('data-storefront-jsonld', 'product');
    document.head.appendChild(script);
  }
  return script;
}

/**
 * @param {{ title?: string, description?: string, canonicalUrl?: string, ogUrl?: string, ogTitle?: string, ogDescription?: string, ogImage?: string, jsonLd?: object }} options
 */
export function updatePageSeo({
  title,
  description,
  canonicalUrl,
  ogUrl,
  ogTitle,
  ogDescription,
  ogImage,
  jsonLd,
} = {}) {
  if (title) {
    document.title = title;
  }
  if (description !== undefined) {
    ensureMetaDescription().setAttribute('content', description || '');
  }
  if (canonicalUrl) {
    ensureCanonicalLink().setAttribute('href', canonicalUrl);
  }
  if (ogUrl) {
    ensureOgMeta('og:url').setAttribute('content', ogUrl);
  }
  if (ogTitle) {
    ensureOgMeta('og:title').setAttribute('content', ogTitle);
  }
  if (ogDescription) {
    ensureOgMeta('og:description').setAttribute('content', ogDescription);
  }
  if (ogImage) {
    ensureOgMeta('og:image').setAttribute('content', ogImage);
  }
  if (jsonLd) {
    ensureJsonLdScript().textContent = JSON.stringify(jsonLd);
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

export function productCanonicalSeo(product, variant = null) {
  const brandSlug = resolveBrandSlug(product);
  const productSlug = product?.slug || String(product?.id || '');
  const sku = String(variant?.sku || product?.variant?.sku || '').trim();
  if (!brandSlug || !productSlug || !sku) {
    return {};
  }
  const canonicalUrl = buildCanonicalProductPath(brandSlug, productSlug, sku);
  const title = `${variant?.displayName || product?.name || productSlug} — StoreFront`;
  const description = productMetaDescription(product);
  const image = product?.primaryImageUrl || product?.primary_image_url || product?.image || '';
  return {
    title,
    description,
    canonicalUrl,
    ogUrl: canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: image || undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: variant?.displayName || product?.name || productSlug,
      url: canonicalUrl,
      sku,
      image: image ? [image] : undefined,
      brand: brandSlug
        ? { '@type': 'Brand', name: product?.brandName || product?.brand_name || brandSlug }
        : undefined,
    },
  };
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
