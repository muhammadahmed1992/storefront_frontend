import type { ProductDetailItem, ProductImage, ProductVariant } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";
import { shouldExcludeFromSpecifications } from "@/lib/reserved-attribute-names";

export interface VariantAttribute {
  attributeTypeId: number;
  attributeTypeName: string;
  attributeValueId: number | null;
  attributeValue: string;
}

export interface SpecificationRow {
  name: string;
  value: string;
}

export interface VariantOptionGroup {
  attributeTypeId: number;
  name: string;
  options: VariantOption[];
}

export interface VariantOption {
  valueKey: string;
  label: string;
}

type RawAttribute = {
  attributeTypeId?: number;
  attribute_type_id?: number;
  attributeTypeName?: string;
  attribute_type_name?: string;
  attributeValueId?: number | null;
  attribute_value_id?: number | null;
  attributeValue?: string | null;
  attribute_value?: string | null;
  value?: string | null;
  name?: string;
};

function readImageUrl(image: ProductImage | Record<string, unknown>): string | null {
  const row = image as ProductImage & {
    imageUrl?: string;
    image_url?: string;
  };
  return row.url ?? row.imageUrl ?? row.image_url ?? null;
}

/** Gallery URLs from product images + primary image, primary first. */
export function resolveProductGallery(product: ProductDetailItem): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];

  const add = (raw: string | null | undefined) => {
    if (!raw?.trim()) return;
    const resolved = resolveMediaUrl(raw);
    if (seen.has(resolved)) return;
    seen.add(resolved);
    urls.push(resolved);
  };

  const sortedImages = [...(product.images ?? [])].sort((a, b) => {
    const aPrimary = a.isPrimary ? 0 : 1;
    const bPrimary = b.isPrimary ? 0 : 1;
    if (aPrimary !== bPrimary) return aPrimary - bPrimary;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });

  for (const image of sortedImages) {
    add(readImageUrl(image));
  }

  if (product.primaryImageUrl) {
    const primary = resolveMediaUrl(product.primaryImageUrl);
    if (seen.has(primary)) {
      const index = urls.indexOf(primary);
      if (index > 0) {
        urls.splice(index, 1);
        urls.unshift(primary);
      }
    } else {
      urls.unshift(primary);
    }
  }

  return urls;
}

/**
 * Maps API attributes to customer-facing specification rows.
 * Filters internal/SEO/ingredients attributes (mirrors backend classification).
 */
function toSpecificationSource(
  raw: RawAttribute
): { attributeTypeId: number | null; name: string; value: string } | null {
  const attributeTypeId =
    raw.attributeTypeId ?? raw.attribute_type_id ?? null;
  const name = (
    raw.name ??
    raw.attributeTypeName ??
    raw.attribute_type_name ??
    ""
  ).trim();
  const value = String(
    raw.value ?? raw.attributeValue ?? raw.attribute_value ?? ""
  ).trim();

  if (!name || !value) return null;
  if (shouldExcludeFromSpecifications(name)) return null;

  return {
    attributeTypeId:
      attributeTypeId != null && Number(attributeTypeId) > 0
        ? Number(attributeTypeId)
        : null,
    name,
    value,
  };
}

function specificationKey(source: {
  attributeTypeId: number | null;
  name: string;
}): string {
  if (source.attributeTypeId != null) {
    return `id:${source.attributeTypeId}`;
  }
  return `name:${source.name.trim().toLowerCase()}`;
}

/**
 * Product-level attributes plus the active variant's attributes, merged for
 * the Specifications table. Variant values override product-level rows when
 * the attribute type matches.
 */
export function buildSpecificationRows(
  productAttributes: ProductDetailItem["attributes"],
  variant: ProductVariant | undefined
): SpecificationRow[] {
  const orderedKeys: string[] = [];
  const rows = new Map<string, SpecificationRow>();

  const upsert = (
    source: { attributeTypeId: number | null; name: string; value: string },
    override: boolean
  ) => {
    const key = specificationKey(source);
    const row = { name: source.name, value: source.value };

    if (rows.has(key)) {
      if (override) rows.set(key, row);
      return;
    }

    orderedKeys.push(key);
    rows.set(key, row);
  };

  for (const attribute of productAttributes ?? []) {
    const source = toSpecificationSource(attribute as RawAttribute);
    if (source) upsert(source, false);
  }

  if (variant) {
    for (const attribute of getVariantAttributes(variant)) {
      if (shouldExcludeFromSpecifications(attribute.attributeTypeName)) continue;
      upsert(
        {
          attributeTypeId: attribute.attributeTypeId,
          name: attribute.attributeTypeName,
          value: attribute.attributeValue,
        },
        true
      );
    }
  }

  return orderedKeys
    .map((key) => rows.get(key))
    .filter((row): row is SpecificationRow => Boolean(row));
}

/**
 * @deprecated Prefer buildSpecificationRows(product.attributes, variant).
 */
export function normalizeSpecificationAttributes(
  attributes: ProductDetailItem["attributes"],
  variant?: ProductVariant
): SpecificationRow[] {
  return buildSpecificationRows(attributes, variant);
}

export function getVariantAttributes(variant: ProductVariant): VariantAttribute[] {
  const rawAttributes = variant.attributes ?? [];

  return rawAttributes
    .map((attribute) => {
      const attributeTypeId = attribute.attributeTypeId ?? 0;
      const attributeTypeName = (attribute.attributeTypeName ?? "").trim();
      const attributeValue = String(
        attribute.attributeValue ?? attribute.value ?? ""
      ).trim();
      const attributeValueId = attribute.attributeValueId ?? null;

      return {
        attributeTypeId,
        attributeTypeName,
        attributeValueId,
        attributeValue,
      };
    })
    .filter(
      (attribute) =>
        attribute.attributeTypeId &&
        attribute.attributeTypeName &&
        attribute.attributeValue
    );
}

export function hasVariantAttributeOptions(variants: ProductVariant[]): boolean {
  return variants.some((variant) => getVariantAttributes(variant).length > 0);
}

export function buildVariantOptionGroups(
  variants: ProductVariant[]
): VariantOptionGroup[] {
  const groups = new Map<
    number,
    { name: string; options: Map<string, VariantOption> }
  >();

  for (const variant of variants) {
    for (const attribute of getVariantAttributes(variant)) {
      const group = groups.get(attribute.attributeTypeId) ?? {
        name: attribute.attributeTypeName,
        options: new Map<string, VariantOption>(),
      };

      const valueKey = String(
        attribute.attributeValueId ?? attribute.attributeValue
      );
      if (!group.options.has(valueKey)) {
        group.options.set(valueKey, {
          valueKey,
          label: attribute.attributeValue,
        });
      }

      groups.set(attribute.attributeTypeId, group);
    }
  }

  return [...groups.entries()]
    .sort(([, a], [, b]) => a.name.localeCompare(b.name))
    .map(([attributeTypeId, group]) => ({
      attributeTypeId,
      name: group.name,
      options: [...group.options.values()].sort((a, b) =>
        a.label.localeCompare(b.label, undefined, { numeric: true })
      ),
    }));
}

export function selectionFromVariant(
  variant: ProductVariant | undefined
): Record<number, string> {
  if (!variant) return {};

  const selection: Record<number, string> = {};
  for (const attribute of getVariantAttributes(variant)) {
    selection[attribute.attributeTypeId] = String(
      attribute.attributeValueId ?? attribute.attributeValue
    );
  }
  return selection;
}

export function variantMatchesSelection(
  variant: ProductVariant,
  selection: Record<number, string>
): boolean {
  const attributes = getVariantAttributes(variant);
  return Object.entries(selection).every(([typeId, valueKey]) => {
    const match = attributes.find(
      (attribute) => attribute.attributeTypeId === Number(typeId)
    );
    if (!match) return false;
    return (
      String(match.attributeValueId ?? match.attributeValue) === valueKey
    );
  });
}

export function resolveVariantFromSelection(
  variants: ProductVariant[],
  selection: Record<number, string>,
  groups: VariantOptionGroup[]
): ProductVariant | undefined {
  if (!groups.length) return undefined;
  if (!groups.every((group) => selection[group.attributeTypeId] != null)) {
    return undefined;
  }

  return variants.find((variant) => variantMatchesSelection(variant, selection));
}

/** Human-readable variant label — prefers attributes over raw SKU. */
export function getVariantLabel(variant: ProductVariant): string {
  const attributes = getVariantAttributes(variant);
  if (attributes.length) {
    return attributes.map((attribute) => attribute.attributeValue).join(" · ");
  }

  if (variant.displayName?.trim()) return variant.displayName.trim();
  return variant.sku;
}

/**
 * Returns the product description for display.
 * Does NOT generate excerpts or fallbacks - uses only the actual description field.
 */
export function productDescriptionText(
  product: ProductDetailItem
): string | null {
  return product.description?.trim() || null;
}
