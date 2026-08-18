/**
 * Mirrors storefront_backend reserved/internal attribute classification.
 * Used when normalizing customer-facing specification rows on the PDP.
 */

export const RESERVED_ATTRIBUTE_TYPE_NAMES = new Set([
  "mrp",
  "tp",
  "price",
  "base_price",
  "sale_price",
  "selling_price",
  "trade_price",
]);

export const INTERNAL_ATTRIBUTE_TYPE_NAMES = new Set([
  "seo_meta_title",
  "seo_meta_description",
  "seo_keywords",
  "seo_canonical_path",
  "tags",
]);

export const INGREDIENTS_ATTRIBUTE_NAMES = new Set(["ingredients"]);

function normalizeAttributeKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "_");
}

export function isReservedAttributeTypeName(name: string): boolean {
  return RESERVED_ATTRIBUTE_TYPE_NAMES.has(normalizeAttributeKey(name));
}

export function isInternalAttributeTypeName(name: string): boolean {
  return INTERNAL_ATTRIBUTE_TYPE_NAMES.has(normalizeAttributeKey(name));
}

export function isIngredientsAttributeName(name: string): boolean {
  return INGREDIENTS_ATTRIBUTE_NAMES.has(normalizeAttributeKey(name));
}

export function shouldExcludeFromSpecifications(name: string): boolean {
  return (
    isIngredientsAttributeName(name) ||
    isReservedAttributeTypeName(name) ||
    isInternalAttributeTypeName(name)
  );
}
