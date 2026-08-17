"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { BrandListItem, CategoryTreeNode } from "@/lib/api-types";
import type {
  ProductListingParamUpdates,
  ProductListingParams,
} from "@/lib/product-listing";

interface ProductListingFiltersProps {
  params: ProductListingParams;
  lockedBrandId?: number;
  onApply: (updates: ProductListingParamUpdates, resetPage?: boolean) => void;
  categoryTree: CategoryTreeNode[];
  brands: BrandListItem[];
  catalogPriceMax?: number | null;
  className?: string;
}

interface CollapsibleSectionProps {
  title: string;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}

function CollapsibleSection({
  title,
  defaultExpanded = true,
  children,
}: CollapsibleSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <section className="border-b">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-neutral-50"
      >
        <h6 className="text-sm font-semibold">{title}</h6>
        <ChevronDownIcon
          className={`h-4 w-4 text-secondary transition-transform cursor-pointer ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>
      {expanded && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

function CategoryFilterNode({
  node,
  activeId,
  depth = 0,
  onSelect,
}: {
  node: CategoryTreeNode;
  activeId?: number;
  depth?: number;
  onSelect: (categoryId: number | undefined) => void;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const [expanded, setExpanded] = useState(true);

  return (
    <li>
      <div className="flex items-center">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex h-7 w-6 shrink-0 items-center justify-center"
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            <ChevronRightIcon
              className={`h-3.5 w-3.5 text-secondary transition-transform ${
                expanded ? "rotate-90" : ""
              }`}
            />
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          className={`nav-link flex-1 justify-start py-1.5 text-sm cursor-pointer ${
            activeId === node.id
              ? "bg-primary-100 font-medium text-primary-700"
              : ""
          }`.trim()}
          style={{ paddingLeft: `${depth * 8}px` }}
        >
          {node.name}
        </button>
      </div>
      {hasChildren && expanded && (
        <ul className="flex flex-col">
          {node.children!.map((child) => (
            <CategoryFilterNode
              key={child.id}
              node={child}
              activeId={activeId}
              depth={depth + 1}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function CategoryFilterTree({
  nodes,
  activeId,
  onSelect,
}: {
  nodes: CategoryTreeNode[];
  activeId?: number;
  onSelect: (categoryId: number | undefined) => void;
}) {
  return (
    <ul className="flex flex-col">
      {nodes.map((node) => (
        <CategoryFilterNode
          key={node.id}
          node={node}
          activeId={activeId}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
}

interface DualRangeSliderProps {
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  step?: number;
  onChange: (min: number, max: number) => void;
}

function DualRangeSlider({
  min,
  max,
  valueMin,
  valueMax,
  step = 10,
  onChange,
}: DualRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<"min" | "max" | null>(null);

  const getPercentage = (value: number) =>
    ((value - min) / (max - min)) * 100;

  const getValueFromPosition = (clientX: number) => {
    if (!trackRef.current) return min;
    const rect = trackRef.current.getBoundingClientRect();
    const percentage = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const rawValue = min + percentage * (max - min);
    return Math.round(rawValue / step) * step;
  };

  const handleMouseDown = (handle: "min" | "max") => (e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(handle);
  };

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newValue = getValueFromPosition(e.clientX);
      if (dragging === "min") {
        onChange(Math.min(newValue, valueMax - step), valueMax);
      } else {
        onChange(valueMin, Math.max(newValue, valueMin + step));
      }
    };

    const handleMouseUp = () => setDragging(null);

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging, valueMin, valueMax, min, max, step, onChange]);

  const minPercent = getPercentage(valueMin);
  const maxPercent = getPercentage(valueMax);

  return (
    <div className="relative py-2">
      <div
        ref={trackRef}
        className="relative h-1.5 w-full cursor-pointer rounded-full bg-neutral-200"
        onClick={(e) => {
          const value = getValueFromPosition(e.clientX);
          const distToMin = Math.abs(value - valueMin);
          const distToMax = Math.abs(value - valueMax);
          if (distToMin < distToMax) {
            onChange(Math.min(value, valueMax - step), valueMax);
          } else {
            onChange(valueMin, Math.max(value, valueMin + step));
          }
        }}
      >
        <div
          className="absolute h-full rounded-full bg-primary"
          style={{
            left: `${minPercent}%`,
            right: `${100 - maxPercent}%`,
          }}
        />
      </div>

      <button
        type="button"
        className="absolute top-1/2 h-4 w-4 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-primary shadow-sm active:cursor-grabbing"
        style={{ left: `calc(${minPercent}% - 8px)` }}
        onMouseDown={handleMouseDown("min")}
        aria-label="Minimum price"
      />
      <button
        type="button"
        className="absolute top-1/2 h-4 w-4 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-primary shadow-sm active:cursor-grabbing"
        style={{ left: `calc(${maxPercent}% - 8px)` }}
        onMouseDown={handleMouseDown("max")}
        aria-label="Maximum price"
      />
    </div>
  );
}

/** Integrated sidebar filter panel with collapsible sections. */
export default function ProductListingFilters({
  params,
  lockedBrandId,
  onApply,
  categoryTree,
  brands,
  catalogPriceMax = null,
  className = "",
}: ProductListingFiltersProps) {
  const PRICE_MIN = 0;
  const priceMax = catalogPriceMax ?? 100;

  const [minDraft, setMinDraft] = useState("");
  const [maxDraft, setMaxDraft] = useState("");
  const [sliderMin, setSliderMin] = useState(PRICE_MIN);
  const [sliderMax, setSliderMax] = useState(priceMax);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const hasBrandSelection =
    lockedBrandId != null
      ? params.brandIds.some((id) => id !== lockedBrandId)
      : params.brandIds.length > 0;

  useEffect(() => {
    setMinDraft(params.minPrice != null ? String(params.minPrice) : "");
    setMaxDraft(params.maxPrice != null ? String(params.maxPrice) : "");
    setSliderMin(params.minPrice ?? PRICE_MIN);
    setSliderMax(params.maxPrice ?? priceMax);
  }, [params.minPrice, params.maxPrice, priceMax]);

  const applyPriceRange = useCallback(
    (min: number | undefined, max: number | undefined) => {
      onApply(
        {
          minPrice: min,
          maxPrice: max != null && max >= priceMax ? undefined : max,
        },
        true
      );
    },
    [onApply, priceMax]
  );

  const debouncedApply = useCallback(
    (min: number | undefined, max: number | undefined) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        applyPriceRange(min, max);
      }, 500);
    },
    [applyPriceRange]
  );

  const handleSliderChange = (min: number, max: number) => {
    setSliderMin(min);
    setSliderMax(max);
    setMinDraft(min > PRICE_MIN ? String(min) : "");
    setMaxDraft(max < priceMax ? String(max) : "");
    debouncedApply(
      min > PRICE_MIN ? min : undefined,
      max < priceMax ? max : undefined
    );
  };

  const handleMinInputChange = (value: string) => {
    setMinDraft(value);
    const parsed = value.trim() ? Number(value) : undefined;
    if (parsed !== undefined && Number.isFinite(parsed) && parsed >= PRICE_MIN) {
      const step = Math.max(1, Math.round(priceMax / 100));
      const clampedMin = Math.min(parsed, sliderMax - step);
      setSliderMin(clampedMin);
      debouncedApply(clampedMin > PRICE_MIN ? clampedMin : undefined, params.maxPrice);
    } else if (!value.trim()) {
      setSliderMin(PRICE_MIN);
      debouncedApply(undefined, params.maxPrice);
    }
  };

  const handleMaxInputChange = (value: string) => {
    setMaxDraft(value);
    const parsed = value.trim() ? Number(value) : undefined;
    if (parsed !== undefined && Number.isFinite(parsed) && parsed <= priceMax) {
      const step = Math.max(1, Math.round(priceMax / 100));
      const clampedMax = Math.max(parsed, sliderMin + step);
      setSliderMax(clampedMax);
      debouncedApply(
        params.minPrice,
        clampedMax < priceMax ? clampedMax : undefined
      );
    } else if (!value.trim()) {
      setSliderMax(priceMax);
      debouncedApply(params.minPrice, undefined);
    }
  };

  const toggleBrand = (brandId: number, checked: boolean) => {
    const next = checked
      ? [...params.brandIds, brandId]
      : params.brandIds.filter((id) => id !== brandId);
    onApply({ brandIds: next }, true);
  };

  return (
    <div className={className}>
      <CollapsibleSection title="Categories" defaultExpanded>
        <button
          type="button"
          onClick={() => onApply({ categoryId: undefined }, true)}
          className={`nav-link mb-2 w-full justify-start py-1.5 text-sm ${
            params.categoryId == null
              ? "bg-primary-100 font-medium text-primary-700"
              : ""
          }`.trim()}
        >
          All categories
        </button>
        {categoryTree.length > 0 ? (
          <CategoryFilterTree
            nodes={categoryTree}
            activeId={params.categoryId}
            onSelect={(categoryId) => onApply({ categoryId }, true)}
          />
        ) : (
          <p className="text-sm text-secondary">No categories available.</p>
        )}
      </CollapsibleSection>

      <CollapsibleSection title="Brands" defaultExpanded>
        {brands.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {brands.map((brand) => (
              <li key={brand.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded py-1.5 px-2 hover:bg-neutral-50">
                  <input
                    type="checkbox"
                    checked={params.brandIds.includes(brand.id)}
                    disabled={lockedBrandId === brand.id}
                    onChange={(event) =>
                      toggleBrand(brand.id, event.target.checked)
                    }
                    className="h-4 w-4 rounded border-neutral-300 text-primary cursor-pointer accent-primary disabled:opacity-60"
                  />
                  <span className="text-sm">{brand.name}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-secondary">No brands available.</p>
        )}
      </CollapsibleSection>

      <CollapsibleSection title="Price" defaultExpanded>
        <div className="space-y-4">
          <DualRangeSlider
            min={PRICE_MIN}
            max={priceMax}
            valueMin={sliderMin}
            valueMax={sliderMax}
            step={Math.max(1, Math.round(priceMax / 100))}
            onChange={handleSliderChange}
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-xs">
              <span className="text-secondary">Min</span>
              <input
                type="number"
                min={PRICE_MIN}
                max={sliderMax}
                inputMode="numeric"
                placeholder="0"
                value={minDraft}
                onChange={(e) => handleMinInputChange(e.target.value)}
                className="form-control text-sm"
              />
            </label>
            <label className="grid gap-1 text-xs">
              <span className="text-secondary">Max</span>
              <input
                type="number"
                min={sliderMin}
                max={priceMax}
                inputMode="numeric"
                placeholder={String(priceMax)}
                value={maxDraft}
                onChange={(e) => handleMaxInputChange(e.target.value)}
                className="form-control text-sm"
              />
            </label>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
