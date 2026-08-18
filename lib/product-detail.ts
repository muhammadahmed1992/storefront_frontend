import type { ProductDetailItem, ProductImage, ProductVariant } from "@/lib/api-types";
import { resolveMediaUrl } from "@/lib/media";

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
 * Maps API product attributes to customer-facing specification rows.
 * Excludes empty values and the special "Ingredients" attribute.
 */
export function normalizeSpecificationAttributes(
  attributes: ProductDetailItem["attributes"]
): SpecificationRow[] {
  if (!attributes?.length) return [];

  return attributes
    .map((attribute) => {
      const raw = attribute as RawAttribute & { name?: string; value?: string };
      const name = (
        raw.name ??
        raw.attributeTypeName ??
        raw.attribute_type_name ??
        ""
      ).trim();
      const value = String(
        raw.value ??
          raw.attributeValue ??
          raw.attribute_value ??
          ""
      ).trim();
      return { name, value };
    })
    .filter((row) => {
      if (!row.name || !row.value) return false;
      // Exclude the special "Ingredients" attribute from specifications
      const nameLower = row.name.toLowerCase();
      return nameLower !== 'ingredients';
    });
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
