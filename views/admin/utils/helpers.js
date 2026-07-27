/**
 * Admin utility functions
 * Extracted from admin-view.js for reusability
 */

import { api } from "../../../components/api.js";

/* ─── String utilities ─────────────────────────────────────────── */

export const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const fmt = (n) =>
  Number(n || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const fmtDate = (s) =>
  s
    ? new Date(s).toLocaleDateString("en-PK", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

export const slugifySegment = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const getCategorySlug = (cat) => {
  const fromSlug = slugifySegment(cat?.slug);
  if (fromSlug) return fromSlug;
  const fromName = slugifySegment(cat?.name);
  if (fromName) return fromName;
  return String(cat?.id || "").trim();
};

/* ─── File/Upload utilities ────────────────────────────────────── */

export const fileAccept = "image/png,image/jpeg,image/webp,image/gif,image/svg+xml";

export const toPreviewUrl = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("data:") || raw.startsWith("blob:")) return raw;
  const base = (api.BASE_URL || "").replace(/\/$/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return base ? `${base}${path}` : raw;
};

export const isManagedUploadPath = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return false;
  if (raw.startsWith("/uploads/")) return true;
  try {
    const u = new URL(raw, api.BASE_URL || window.location.origin);
    return u.pathname.startsWith("/uploads/");
  } catch {
    return false;
  }
};

/* ─── Attribute type utilities ─────────────────────────────────── */

/**
 * Types that support a predefined option list (Manage Values + variant dropdown).
 */
export function attrTypeUsesPredefinedOptions(dt) {
  const d = String(dt ?? "").toLowerCase();
  return d === "select" || d === "multiselect";
}

/** API returns `string` for free-form text; form uses value `text`. */
export function apiDataTypeToFormSelectValue(dt) {
  const d = String(dt ?? "").toLowerCase();
  if (d === "string") return "text";
  return d || "text";
}

export function displayDataTypeLabel(dt) {
  const d = String(dt ?? "").toLowerCase();
  if (d === "string") return "text";
  return d || "—";
}

/**
 * Which control to show for a variant attribute row (driven by stored attribute_types.data_type).
 */
export function variantAttributeUiKind(typeObj) {
  const raw = String(
    typeObj?.data_type ?? typeObj?.dataType ?? "",
  ).toLowerCase();

  if (raw === "select" || raw === "multiselect") return "select";
  if (raw === "number" || raw === "decimal") return "number";
  if (raw === "boolean") return "boolean";
  if (raw === "date") return "date";
  return "text";
}

/**
 * After loading attribute type metadata, align each variant row so select types use IDs
 * and text/number types use free_value (not stale predefined IDs).
 */
export function normalizeLoadedVariantAttrs(variantRows, attrTypes) {
  const types = attrTypes?.types || [];
  const valuesMap = attrTypes?.valuesMap || new Map();
  for (const row of variantRows || []) {
    for (const a of row.attrs || []) {
      const tid = Number(a.attribute_type_id);
      if (!tid) continue;
      const t = types.find((x) => Number(x.id) === tid);
      if (variantAttributeUiKind(t) === "select") {
        if (Number(a.attribute_value_id) > 0) a.free_value = "";
        continue;
      }
      if (
        !String(a.free_value ?? "").trim() &&
        Number(a.attribute_value_id) > 0
      ) {
        const vv = (valuesMap.get(tid) || []).find(
          (x) => Number(x.id) === Number(a.attribute_value_id),
        );
        if (vv) a.free_value = String(vv.display_name || vv.value || "");
      }
      a.attribute_value_id = "";
    }
  }
}

export function validateVariantAttributesBeforeSave(variantRows, attrTypes, toast) {
  const types = attrTypes?.types || [];
  const typeById = (tid) => types.find((x) => Number(x.id) === Number(tid));
  for (let vi = 0; vi < (variantRows || []).length; vi++) {
    const v = variantRows[vi];
    for (const a of v.attrs || []) {
      const tid = a.attribute_type_id;
      if (!tid) continue;
      const t = typeById(tid);
      const kind = variantAttributeUiKind(t);
      const label = t?.display_name || t?.displayName || t?.name || "attribute";
      if (kind === "select") {
        if (!a.attribute_value_id) {
          toast(`Variant ${vi + 1}: choose a value for "${label}".`, "error");
          return false;
        }
        continue;
      }
      const raw = String(a.free_value ?? "").trim();
      if (!raw) {
        toast(`Variant ${vi + 1}: enter a value for "${label}".`, "error");
        return false;
      }
      if (kind === "number") {
        if (!Number.isFinite(Number(raw))) {
          toast(
            `Variant ${vi + 1}: "${label}" must be a valid number.`,
            "error",
          );
          return false;
        }
        continue;
      }
      if (kind === "boolean") {
        const lv = raw.toLowerCase();
        if (!["true", "false", "0", "1"].includes(lv)) {
          toast(
            `Variant ${vi + 1}: "${label}" must be true or false.`,
            "error",
          );
          return false;
        }
        continue;
      }
      if (kind === "date") {
        if (Number.isNaN(Date.parse(raw))) {
          toast(`Variant ${vi + 1}: "${label}" needs a valid date.`, "error");
          return false;
        }
        continue;
      }
      const minL = t?.min_length ?? t?.minLength;
      const maxL = t?.max_length ?? t?.maxLength;
      const minNum =
        minL != null && minL !== "" && Number.isFinite(Number(minL))
          ? Number(minL)
          : null;
      const maxNum =
        maxL != null && maxL !== "" && Number.isFinite(Number(maxL))
          ? Number(maxL)
          : null;
      const len = raw.length;
      if (minNum != null && len < minNum) {
        toast(
          `Variant ${vi + 1}: "${label}" must be at least ${minNum} characters.`,
          "error",
        );
        return false;
      }
      if (maxNum != null && len > maxNum) {
        toast(
          `Variant ${vi + 1}: "${label}" must be at most ${maxNum} characters.`,
          "error",
        );
        return false;
      }
    }
  }
  return true;
}

/* ─── Order utilities ──────────────────────────────────────────── */

export {
  ORDER_STATUS_IDS,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_VALUE_TO_ID,
  REVENUE_ELIGIBLE_STATUS_ID,
  COMPLETED_ORDER_STATUS_ID,
  getOrderStatusById,
  getOrderStatusByValue,
  isDeliveredOrder,
} from '../../../utils/order-lifecycle.js';

import {
  ORDER_STATUSES,
  isDeliveredOrder,
} from '../../../utils/order-lifecycle.js';

/** @deprecated Use isDeliveredOrder */
export function isCompletedOrder(order) {
  return isDeliveredOrder(order);
}

export function sumCompletedOrderRevenue(orders = []) {
  return orders
    .filter(isDeliveredOrder)
    .reduce((sum, order) => sum + Number(order.total_amount || order.totalAmount || 0), 0);
}

export function statusBadge(statusOrId, statusName) {
  let s;
  const numericId = Number(statusOrId);
  if (Number.isInteger(numericId) && numericId > 0) {
    s = ORDER_STATUSES.find((x) => x.id === numericId);
  }
  if (!s && statusName) {
    s = ORDER_STATUSES.find(
      (x) => x.value === String(statusName).toLowerCase() || x.label.toLowerCase() === String(statusName).toLowerCase(),
    );
  }
  if (!s && typeof statusOrId === 'string') {
    s = ORDER_STATUSES.find((x) => x.value === statusOrId.toLowerCase());
  }
  if (!s && statusName) {
    const label = String(statusName).trim();
    if (label) {
      s = { label: label.charAt(0).toUpperCase() + label.slice(1), color: 'neutral' };
    }
  }
  s = s || ORDER_STATUSES[0];
  return `<span class="badge badge-${s.color}">${esc(s.label)}</span>`;
}

/* ─── Data normalization ───────────────────────────────────────── */

export function normalizeList(res) {
  if (Array.isArray(res)) return res;
  if (res?.data && Array.isArray(res.data)) return res.data;
  return [];
}

/** Format ISO datetime for `<input type="datetime-local">` in local timezone. */
export function toDatetimeLocalValue(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parse `<input type="datetime-local">` value to Date. */
export function fromDatetimeLocalValue(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
