/**
 * Canonical category slug resolution — mirrors backend resolveCategorySlug.
 * Prefer DB slug; fall back to slugified category name only when missing.
 */
export function resolveCategorySlug(product, pathFallback = '') {
  if (pathFallback) return pathFallback;
  const explicit = product?.categorySlug ?? product?.category_slug;
  if (explicit) return String(explicit);
  return slugifyCategory(product?.categoryName ?? product?.category_name ?? '');
}

export function slugifyCategory(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
