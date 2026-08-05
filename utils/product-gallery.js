/**
 * Product gallery URL resolution for PDP — supports variant-specific media when present.
 */
import { previewUrl } from './storefront-catalog.js';

export function sortProductImages(images = []) {
  return images.slice().sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return Number(a.displayOrder ?? a.display_order ?? 0) - Number(b.displayOrder ?? b.display_order ?? 0);
  });
}

function mapImageRecordsToUrls(images) {
  return images
    .map((img) => {
      if (typeof img === 'string') return previewUrl(img);
      return previewUrl(img.imageUrl || img.image_url || img.url);
    })
    .filter(Boolean);
}

/**
 * Returns variant-specific gallery URLs when the variant carries its own media.
 * Returns null when the product-level gallery should be used.
 */
export function resolveGalleryUrlsForVariant(product, variant, productImages = []) {
  const variantImages = variant?.images;
  if (Array.isArray(variantImages) && variantImages.length) {
    const urls = mapImageRecordsToUrls(variantImages);
    if (urls.length) return urls;
  }

  const variantImageUrl = variant?.primaryImageUrl
    || variant?.primary_image_url
    || variant?.imageUrl
    || variant?.image_url;
  if (variantImageUrl) {
    const url = previewUrl(variantImageUrl);
    if (url) return [url];
  }

  const variantId = variant?.id;
  if (variantId && productImages.length) {
    const forVariant = productImages.filter(
      (img) => Number(img.variantId ?? img.variant_id) === Number(variantId),
    );
    if (forVariant.length) {
      const urls = mapImageRecordsToUrls(forVariant);
      if (urls.length) return urls;
    }
  }

  return null;
}

export function resolveProductGalleryUrls(product, productImages = []) {
  const urls = productImages.length
    ? mapImageRecordsToUrls(productImages)
    : [previewUrl(product.primaryImageUrl || product.primary_image_url) || 'uikit-images/product-basic/1.png'];
  const filtered = urls.filter(Boolean);
  if (filtered.length) return filtered;
  return ['uikit-images/product-basic/1.png'];
}

export function resolveGalleryUrls(product, variant = null) {
  const productImages = sortProductImages(product?.images || []);
  const variantUrls = variant
    ? resolveGalleryUrlsForVariant(product, variant, productImages)
    : null;
  return variantUrls ?? resolveProductGalleryUrls(product, productImages);
}
