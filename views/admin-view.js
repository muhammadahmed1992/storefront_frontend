/**
 * Admin Dashboard — full CRUD panel
 * Tabs: Dashboard · Orders · Products · Categories & Brands · Menu Manager
 */
import { api } from "../components/api.js";
import { navigate } from "../components/spa-router.js";
import {
  refreshMegaCategoriesFromStorage,
  ADMIN_NAV_STORAGE_KEY,
  setAdminMenuConfig,
} from "../components/nav-catalog.js";
import "../components/thumbnail.js";

/* ─── helpers ─────────────────────────────────────────────────── */
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const fmt = (n) =>
  Number(n || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const fmtDate = (s) =>
  s
    ? new Date(s).toLocaleDateString("en-PK", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";
const fileAccept = "image/png,image/jpeg,image/webp,image/gif,image/svg+xml";
const toPreviewUrl = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("data:") || raw.startsWith("blob:")) return raw;
  const base = (api.BASE_URL || "").replace(/\/$/, "");
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  return base ? `${base}${path}` : raw;
};
const isManagedUploadPath = (value) => {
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
const slugifySegment = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const getCategorySlug = (cat) => {
  const fromSlug = slugifySegment(cat?.slug);
  if (fromSlug) return fromSlug;
  const fromName = slugifySegment(cat?.name);
  if (fromName) return fromName;
  return String(cat?.id || "").trim();
};

/**
 * Types that support a predefined option list (Manage Values + variant dropdown).
 */
function attrTypeUsesPredefinedOptions(dt) {
  const d = String(dt ?? "").toLowerCase();
  return d === "select" || d === "multiselect";
}

/** API returns `string` for free-form text; form uses value `text`. */
function apiDataTypeToFormSelectValue(dt) {
  const d = String(dt ?? "").toLowerCase();
  if (d === "string") return "text";
  return d || "text";
}

function displayDataTypeLabel(dt) {
  const d = String(dt ?? "").toLowerCase();
  if (d === "string") return "text";
  return d || "—";
}

/**
 * Which control to show for a variant attribute row (driven by stored attribute_types.data_type).
 */
function variantAttributeUiKind(typeObj) {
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
function normalizeLoadedVariantAttrs(variantRows, attrTypes) {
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

function validateVariantAttributesBeforeSave(variantRows, attrTypes, toast) {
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
          toast(`Variant ${vi + 1}: choose a value for “${label}”.`, "error");
          return false;
        }
        continue;
      }
      const raw = String(a.free_value ?? "").trim();
      if (!raw) {
        toast(`Variant ${vi + 1}: enter a value for “${label}”.`, "error");
        return false;
      }
      if (kind === "number") {
        if (!Number.isFinite(Number(raw))) {
          toast(
            `Variant ${vi + 1}: “${label}” must be a valid number.`,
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
            `Variant ${vi + 1}: “${label}” must be true or false.`,
            "error",
          );
          return false;
        }
        continue;
      }
      if (kind === "date") {
        if (Number.isNaN(Date.parse(raw))) {
          toast(`Variant ${vi + 1}: “${label}” needs a valid date.`, "error");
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
          `Variant ${vi + 1}: “${label}” must be at least ${minNum} characters.`,
          "error",
        );
        return false;
      }
      if (maxNum != null && len > maxNum) {
        toast(
          `Variant ${vi + 1}: “${label}” must be at most ${maxNum} characters.`,
          "error",
        );
        return false;
      }
    }
  }
  return true;
}

function buildVariantAttributePayloads(attrs, attrTypes) {
  console.log(attrs);
  console.log(attrTypes);
  const types = attrTypes?.types || [];
  return (attrs || [])
    .filter((a) => {
      if (!a.attribute_type_id) return false;
      const t = types.find((x) => Number(x.id) === Number(a.attribute_type_id));
      const kind = variantAttributeUiKind(t);
      if (kind === "select") return !!a.attribute_value_id;
      return String(a.free_value ?? "").trim().length > 0;
    })
    .map((a) => {
      const tid = Number(a.attribute_type_id);
      const t = types.find((x) => Number(x.id) === tid);
      const kind = variantAttributeUiKind(t);
      if (kind === "select") {
        return {
          attributeTypeId: tid,
          attributeValueId: Number(a.attribute_value_id),
        };
      }
      const val = String(a.free_value ?? "").trim();
      if (kind === "boolean") {
        const lv = val.toLowerCase();
        const normalized = lv === "true" || lv === "1" ? "true" : "false";
        return { attributeTypeId: tid, value: normalized };
      }
      if (kind === "number") {
        return { attributeTypeId: tid, value: String(Number(val)) };
      }
      return { attributeTypeId: tid, value: val };
    });
}

/** Preview only — backend `VariantSkuBuilder` is authoritative on save. */
function previewVariantSku(productSlug, attrs) {
  let slug = slugifySegment(productSlug);
  if (!slug) slug = "prd";
  const parts = (attrs || [])
    .map((a) => {
      const tid = Number(a.attribute_type_id);
      if (!tid) return null;
      const vid = Number(a.attribute_value_id);
      if (vid > 0)
        return {
          ord: `${String(tid).padStart(5, "0")}-V${vid}`,
          seg: `T${tid}V${vid}`,
        };
      const fv = String(a.free_value ?? "").trim();
      if (!fv) return null;
      const fslug = slugifySegment(fv).slice(0, 28) || "v";
      return {
        ord: `${String(tid).padStart(5, "0")}-F${fslug}`,
        seg: `T${tid}F${fslug}`,
      };
    })
    .filter(Boolean)
    .sort((x, y) => x.ord.localeCompare(y.ord))
    .map((x) => x.seg);
  const attr = parts.join("-");
  const raw = parts.length === 0 ? `${slug}-std` : `${slug}--${attr}`;
  return (
    raw
      .toUpperCase()
      .replace(/[^A-Z0-9\-]/g, "")
      .slice(0, 120) || "SKU"
  );
}

async function uploadImageFromInput(inputEl, folder = "general") {
  const file = inputEl?.files?.[0];
  if (!file) throw new Error("Please select an image file first.");
  const result = await api.uploads.uploadImage(file, { folder });
  return result.relativePath;
}
const activeRequestKeys = new Set();
function buildBrandIdempotencyKey({
  isEdit,
  brandId,
  name,
  slug,
  description,
  logoPath,
  file,
}) {
  const filePart = file ? `${file.name}:${file.size}` : "no-file";
  return [
    isEdit ? "brand-update" : "brand-create",
    brandId || "new",
    name || "",
    slug || "",
    description || "",
    logoPath || "",
    filePart,
  ].join("|");
}

const ORDER_STATUSES = [
  { id: 1, label: "Pending", cls: "badge-orange" },
  { id: 2, label: "Confirmed", cls: "badge-green" },
  { id: 3, label: "Shipped", cls: "badge-blue" },
  { id: 4, label: "Delivered", cls: "badge-green" },
  { id: 5, label: "Rejected", cls: "badge-red" },
  { id: 6, label: "Cancelled", cls: "badge-red" },
];

function statusBadge(statusId, statusLabel) {
  const s = ORDER_STATUSES.find((x) => x.id === Number(statusId)) || {
    label: statusLabel || "New",
    cls: "badge-neutral",
  };
  return `<span class="badge ${s.cls}">${esc(s.label)}</span>`;
}

let inMemoryMenuConfig = null;
function loadMenuConfig() {
  return inMemoryMenuConfig;
}
function saveMenuConfig(cfg) {
  inMemoryMenuConfig = cfg || null;
  setAdminMenuConfig(inMemoryMenuConfig);
}

/* ─── icon library ────────────────────────────────────────────── */
const ICON = {
  dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  orders: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`,
  products: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v6"/><path d="M16.76 3a2 2 0 0 1 1.8 1.1l2.23 4.479a2 2 0 0 1 .21.891V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.47a2 2 0 0 1 .21-.894L5.44 4.1A2 2 0 0 1 7.24 3z"/><path d="M3 9h18"/></svg>`,
  catalog: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  menu: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/></svg>`,
  back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>`,
  edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>`,
  eye: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  chevronD: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>`,
  attrTypes: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
};

/* ─── Sidebar nav items ───────────────────────────────────────── */
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: ICON.dashboard },
  { key: "orders", label: "Orders", icon: ICON.orders },
  { key: "products", label: "Products", icon: ICON.products },
  { key: "catalog", label: "Categories & Brands", icon: ICON.catalog },
  { key: "attrTypes", label: "Attribute Types", icon: ICON.attrTypes },
  { key: "menu", label: "Menu Manager", icon: ICON.menu },
];

/* ═══════════════════════════════════════════════════════════════
   MAIN MOUNT
═══════════════════════════════════════════════════════════════ */
export async function mountAdmin(outlet) {
  document.title = "Admin — PharmaCeris";

  /* ─── Local state ─── */
  let activeTab = "dashboard";
  let orders = [];
  let products = [];
  let categories = [];
  let brands = [];
  let ingredients = [];
  let attrTypesList = [];
  let menuConfig = loadMenuConfig() || getDefaultMenuConfig();

  /* ─── Shell ─── */
  outlet.innerHTML = `
<div class="admin-shell" id="adminShell">
  <style>
    @keyframes spin { to { transform: rotate(360deg); } }
    .admin-shell { display:flex; min-height:100vh; font-family:inherit; }
    .admin-sidebar {
      width:220px; flex-shrink:0; background:#1a2a4a; color:#c8d3e8;
      display:flex; flex-direction:column;
    }
    @media(max-width:768px){ .admin-sidebar{ display:none; } }
    .admin-sidebar-logo {
      padding:18px 16px 14px; border-bottom:1px solid rgba(255,255,255,.1);
      font-size:17px; font-weight:700; color:#fff; letter-spacing:-.02em;
      display:flex; align-items:center; gap:10px;
    }
    .admin-sidebar-logo .logo-dot {
      width:30px; height:30px; background:#0d6efd; border-radius:7px;
      display:flex; align-items:center; justify-content:center; flex-shrink:0;
    }
    .admin-nav { padding:10px 8px; flex:1; }
    .admin-nav-item {
      display:flex; align-items:center; gap:10px; padding:9px 10px;
      border-radius:8px; cursor:pointer; font-size:13.5px; font-weight:500;
      color:#9ab0cc; border:none; background:none; width:100%; text-align:left;
      transition:background .15s, color .15s;
    }
    .admin-nav-item:hover { background:rgba(255,255,255,.07); color:#fff; }
    .admin-nav-item.is-active { background:rgba(13,110,253,.25); color:#fff; }
    .admin-nav-divider { border-top:1px solid rgba(255,255,255,.08); margin:6px 0; }
    .admin-sidebar-bottom { padding:10px 8px 16px; }

    .admin-main { flex:1; display:flex; flex-direction:column; background:#f4f5f7; overflow:auto; }
    .admin-topbar {
      background:#fff; border-bottom:1px solid #e6e8ec; padding:0 20px;
      height:52px; display:flex; align-items:center; gap:12px; flex-shrink:0;
      position:sticky; top:0; z-index:10;
    }
    .admin-topbar-title { font-size:16px; font-weight:700; color:#1a2a4a; }
    .admin-content { padding:20px; flex:1; }
    @media(max-width:768px){ .admin-content{ padding:12px; } }

    /* stat cards */
    .admin-stats { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px; margin-bottom:20px; }
    .stat-card { background:#fff; border-radius:10px; padding:16px 18px; border:1px solid #e6e8ec; }
    .stat-card-icon { width:38px; height:38px; border-radius:9px; display:flex; align-items:center; justify-content:center; margin-bottom:10px; }
    .stat-card-val { font-size:22px; font-weight:700; color:#1a2a4a; line-height:1.1; }
    .stat-card-label { font-size:12px; color:#6b7280; margin-top:4px; }
    .stat-card-sub { font-size:11px; margin-top:6px; }

    /* table */
    .admin-card { background:#fff; border:1px solid #e6e8ec; border-radius:10px; overflow:hidden; margin-bottom:16px; }
    .admin-card-head { padding:14px 18px; border-bottom:1px solid #e6e8ec; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
    .admin-card-title { font-size:14px; font-weight:700; color:#1a2a4a; }
    .admin-table-wrap { overflow-x:auto; }
    .admin-table { width:100%; border-collapse:collapse; font-size:13px; }
    .admin-table th { padding:10px 14px; text-align:left; font-weight:600; color:#6b7280; font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; border-bottom:1px solid #e6e8ec; background:#f8f9fb; }
    .admin-table td { padding:11px 14px; border-bottom:1px solid #f0f1f3; color:#374151; vertical-align:middle; }
    .admin-table tr:last-child td { border-bottom:none; }
    .admin-table tr:hover td { background:#fafbfc; }
    .admin-table td.right, .admin-table th.right { text-align:right; }

    /* badges */
    .badge { display:inline-flex; align-items:center; padding:2px 9px; border-radius:99px; font-size:11px; font-weight:600; }
    .badge-green  { background:#dcfce7; color:#166534; }
    .badge-orange { background:#fef9c3; color:#854d0e; }
    .badge-blue   { background:#dbeafe; color:#1e40af; }
    .badge-red    { background:#fee2e2; color:#991b1b; }
    .badge-neutral{ background:#f3f4f6; color:#374151; }

    /* modal / drawer */
    .admin-overlay { position:fixed; inset:0; background:rgba(0,0,0,.4); z-index:500; display:none; }
    .admin-overlay.open { display:block; }
    .admin-drawer {
      position:fixed; top:0; right:0; bottom:0; width:min(520px,100vw);
      background:#fff; z-index:510; transform:translateX(100%);
      transition:transform .28s cubic-bezier(.4,0,.2,1);
      display:flex; flex-direction:column; box-shadow:-6px 0 32px rgba(0,0,0,.12);
    }
    .admin-drawer.open { transform:translateX(0); }
    .admin-drawer-head { padding:16px 20px; border-bottom:1px solid #e6e8ec; display:flex; align-items:center; justify-content:space-between; flex-shrink:0; }
    .admin-drawer-title { font-size:15px; font-weight:700; color:#1a2a4a; }
    .admin-drawer-body { flex:1; overflow-y:auto; padding:20px; }
    .admin-drawer-foot { padding:14px 20px; border-top:1px solid #e6e8ec; display:flex; gap:10px; justify-content:flex-end; flex-shrink:0; }

    /* detail panel */
    .admin-detail-panel { background:#f8f9fb; border:1px solid #e6e8ec; border-radius:10px; padding:18px; margin-top:14px; display:none; }
    .admin-detail-panel.open { display:block; }
    .detail-row { display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #f0f1f3; font-size:13px; }
    .detail-row:last-child { border-bottom:none; }
    .detail-label { color:#6b7280; }

    /* form helpers */
    .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    @media(max-width:480px){ .form-grid{ grid-template-columns:1fr; } }
    .form-full { grid-column:1/-1; }
    .form-group { display:flex; flex-direction:column; gap:4px; }
    .form-group label { font-size:12px; font-weight:600; color:#374151; }
    .form-group input, .form-group select, .form-group textarea {
      padding:8px 10px; border:1.5px solid #d1d5db; border-radius:6px;
      font-size:13px; font-family:inherit; outline:none; color:#111827;
      transition:border-color .15s;
    }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color:#0d6efd; }
    .form-group textarea { resize:vertical; min-height:80px; }
    .field-help { font-size:11.5px; color:#9ca3af; margin:2px 0 0; line-height:1.45; }
    .compact-number-input {
      width:44px !important; min-width:44px; padding:4px 6px !important; text-align:center;
      font-variant-numeric: tabular-nums;
    }
    .attrtype-form { display:flex; flex-direction:column; gap:14px; }
    .attrtype-section {
      border:1px solid #e6e8ec; border-radius:8px; padding:12px; background:#fafbfc;
      display:flex; flex-direction:column; gap:10px;
    }
    .attrtype-section-title { font-size:12px; font-weight:700; color:#1f2937; margin:0; }
    .toggle-option { border:1px solid #e6e8ec; border-radius:8px; background:#fff; padding:10px 12px; }
    .toggle-option .toggle { margin-bottom:6px; }
    .input-hint { font-size:11px; color:#9ca3af; margin-top:2px; }

    /* tabs filter */
    .tab-bar { display:flex; gap:4px; background:#f3f4f6; border-radius:8px; padding:4px; }
    .tab-pill { padding:5px 14px; border-radius:5px; font-size:12.5px; font-weight:600; cursor:pointer; border:none; background:none; color:#6b7280; transition:all .15s; }
    .tab-pill.active { background:#fff; color:#1a2a4a; box-shadow:0 1px 4px rgba(0,0,0,.08); }

    /* toggle switch */
    .toggle-wrap { display:flex; align-items:center; gap:8px; }
    .toggle { position:relative; width:38px; height:22px; }
    .toggle input { opacity:0; width:0; height:0; }
    .toggle-slider { position:absolute; inset:0; background:#d1d5db; border-radius:11px; cursor:pointer; transition:background .2s; }
    .toggle-slider:before { content:''; position:absolute; width:16px; height:16px; left:3px; top:3px; background:#fff; border-radius:50%; transition:transform .2s; }
    .toggle input:checked + .toggle-slider { background:#0d6efd; }
    .toggle input:checked + .toggle-slider:before { transform:translateX(16px); }

    /* search input */
    .admin-search { padding:6px 10px; border:1.5px solid #d1d5db; border-radius:6px; font-size:13px; outline:none; width:200px; }
    .admin-search:focus { border-color:#0d6efd; }

    /* menu builder */
    .menu-category { border:1px solid #e6e8ec; border-radius:8px; margin-bottom:12px; overflow:hidden; }
    .menu-cat-header { padding:12px 16px; background:#f8f9fb; display:flex; align-items:center; gap:10px; cursor:pointer; }
    .menu-cat-body { padding:14px 16px; display:none; }
    .menu-cat-body.open { display:block; }
    .menu-link-item { display:flex; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid #f0f1f3; }
    .menu-link-item:last-child { border-bottom:none; }
    .menu-link-input { flex:1; padding:5px 8px; border:1px solid #d1d5db; border-radius:5px; font-size:12.5px; }

    /* empty state */
    .empty-state { text-align:center; padding:48px 20px; color:#9ca3af; }
    .empty-state svg { margin-bottom:12px; opacity:.35; }
    .empty-state p { font-size:13.5px; }

    /* variant/ingredient rows */
    .variant-row, .ing-row { display:flex; gap:8px; align-items:center; margin-bottom:8px; }
    .variant-row input, .ing-row input, .variant-row select { flex:1; padding:6px 8px; border:1px solid #d1d5db; border-radius:5px; font-size:12.5px; }
    .row-del-btn { width:28px; height:28px; display:flex; align-items:center; justify-content:center; background:none; border:1px solid #fca5a5; border-radius:5px; color:#ef4444; cursor:pointer; flex-shrink:0; }

    /* ── Product full-screen modal ── */
    .prod-modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.55); z-index:600; display:none; align-items:center; justify-content:center; padding:16px; }
    .prod-modal-overlay.open { display:flex; }
    .prod-modal { background:#fff; border-radius:12px; width:min(940px,100%); height:min(90vh,840px); display:flex; flex-direction:column; box-shadow:0 20px 70px rgba(0,0,0,.22); overflow:hidden; }
    .prod-modal-head { padding:0 20px; border-bottom:1px solid #e6e8ec; display:flex; align-items:stretch; gap:0; flex-shrink:0; min-height:52px; }
    .prod-modal-title { font-size:14px; font-weight:700; color:#1a2a4a; padding:14px 16px 14px 0; flex-shrink:0; border-right:1px solid #e6e8ec; margin-right:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:220px; }
    .prod-tab-bar { display:flex; flex:1; overflow-x:auto; scrollbar-width:none; }
    .prod-tab-bar::-webkit-scrollbar { display:none; }
    .prod-tab { padding:0 16px; border:none; background:none; font-size:12.5px; font-weight:600; color:#6b7280; cursor:pointer; border-bottom:2.5px solid transparent; white-space:nowrap; transition:all .15s; height:100%; }
    .prod-tab:hover { color:#1a2a4a; background:#f8f9fb; }
    .prod-tab.active { color:#0d6efd; border-bottom-color:#0d6efd; background:#f0f7ff; }
    .prod-modal-close-btn { margin-left:auto; padding:0 12px; border:none; background:none; font-size:18px; color:#9ca3af; cursor:pointer; flex-shrink:0; }
    .prod-modal-close-btn:hover { color:#374151; }
    .prod-modal-body { flex:1; overflow-y:auto; padding:22px 24px; }
    .prod-modal-body::-webkit-scrollbar { width:5px; }
    .prod-modal-body::-webkit-scrollbar-thumb { background:#e6e8ec; border-radius:3px; }
    .prod-modal-foot { padding:12px 20px; border-top:1px solid #e6e8ec; display:flex; gap:8px; justify-content:flex-end; align-items:center; flex-shrink:0; background:#f8f9fb; }
    .prod-modal-foot .tab-hint { font-size:11.5px; color:#9ca3af; margin-right:auto; }

    /* image card */
    .image-card { padding:10px 12px; border:1.5px solid #e6e8ec; border-radius:8px; margin-bottom:8px; transition:border-color .15s; background:#fff; }
    .image-card.is-primary { border-color:#0d6efd; background:#f0f7ff; }

    /* variant card */
    .variant-card { border:1.5px solid #e6e8ec; border-radius:8px; margin-bottom:10px; }
    .variant-card-head { padding:10px 14px; background:#f8f9fb; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #e6e8ec; }
    .variant-card-body { padding:14px; }

    /* attr row */
    .attr-row { padding:10px 12px; border:1px solid #e6e8ec; border-radius:7px; margin-bottom:8px; background:#fafafa; }

    /* pricing notice */
    .notice-box { padding:10px 14px; border-radius:7px; font-size:12.5px; line-height:1.5; }
    .notice-warning { background:#fffbeb; border:1px solid #fde68a; color:#92400e; }
    .notice-info    { background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; }

    /* ── Menu Manager ────────────────────────────────────────── */
    .mm-layout { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
    @media(max-width:900px){ .mm-layout{ grid-template-columns:1fr; } }
    .mm-panel { background:#fff; border:1px solid #e6e8ec; border-radius:10px; overflow:hidden; }
    .mm-panel-head {
      padding:12px 16px; background:#f8f9fb; border-bottom:1px solid #e6e8ec;
      font-size:13px; font-weight:700; color:#1a2a4a;
      display:flex; align-items:center; justify-content:space-between;
    }
    .mm-panel-body { padding:12px; max-height:calc(100vh - 220px); overflow-y:auto; }
    .mm-panel-body::-webkit-scrollbar { width:4px; }
    .mm-panel-body::-webkit-scrollbar-thumb { background:#e6e8ec; border-radius:2px; }

    .mm-brand-card {
      border:1.5px solid #e6e8ec; border-radius:8px; margin-bottom:10px;
      transition:box-shadow .15s; background:#fff;
    }
    .mm-brand-card.is-active { border-color:#0d6efd; }
    .mm-brand-card-head {
      display:flex; align-items:center; gap:8px; padding:10px 12px;
      cursor:default;
    }
    .mm-brand-order { display:flex; flex-direction:column; gap:1px; flex-shrink:0; }
    .mm-brand-order button {
      width:20px; height:16px; background:none; border:1px solid #e6e8ec; border-radius:3px;
      font-size:10px; line-height:1; cursor:pointer; color:#6b7280; padding:0;
    }
    .mm-brand-order button:hover { background:#f0f7ff; color:#0d6efd; }
    .mm-brand-icon { font-size:20px; flex-shrink:0; }
    .mm-brand-thumb {
      width:32px; height:32px; border:1px solid #e6e8ec; border-radius:0; background:#fff;
      display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;
    }
    .mm-brand-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
    .mm-brand-thumb-fallback { font-size:11px; font-weight:700; color:#6b7280; }
    .mm-brand-info { flex:1; min-width:0; }
    .mm-brand-name { font-size:13px; font-weight:700; color:#1a2a4a; }
    .mm-brand-tagline { font-size:11px; color:#9ca3af; margin-top:1px; }
    .mm-brand-actions { display:flex; gap:6px; align-items:center; flex-shrink:0; }
    .mm-toggle {
      position:relative; width:36px; height:20px; display:inline-block; flex-shrink:0;
    }
    .mm-toggle input { opacity:0; width:0; height:0; }
    .mm-toggle-slider {
      position:absolute; inset:0; background:#e5e7eb; border-radius:20px; cursor:pointer;
      transition:background .2s;
    }
    .mm-toggle-slider:before {
      content:''; position:absolute; width:14px; height:14px; background:#fff;
      border-radius:50%; top:3px; left:3px; transition:transform .2s;
    }
    .mm-toggle input:checked + .mm-toggle-slider { background:#0d6efd; }
    .mm-toggle input:checked + .mm-toggle-slider:before { transform:translateX(16px); }

    .mm-brand-body { padding:10px 12px 12px; border-top:1px solid #e6e8ec; background:#fafbfc; display:none; }
    .mm-brand-body.open { display:block; }
    .mm-field-row { display:flex; gap:8px; margin-bottom:8px; }
    .mm-field-row input { flex:1; padding:5px 8px; border:1px solid #d1d5db; border-radius:5px; font-size:12px; }
    .mm-field-row input:focus { outline:none; border-color:#0d6efd; }
    .mm-field-label { font-size:11px; font-weight:600; color:#6b7280; margin-bottom:3px; display:block; }

    .mm-group { border:1px solid #e6e8ec; border-radius:6px; margin-bottom:8px; overflow:hidden; }
    .mm-group-head {
      display:flex; align-items:center; gap:8px; padding:7px 10px;
      background:#f8f9fb; border-bottom:1px solid #e6e8ec;
    }
    .mm-group-head input {
      flex:1; border:none; background:none; font-size:12px; font-weight:600;
      color:#1a2a4a; padding:2px 0; outline:none;
    }
    .mm-group-body { padding:8px 10px; display:flex; flex-wrap:wrap; gap:6px; }
    .mm-cat-chip {
      display:flex; align-items:center; gap:5px; padding:3px 8px;
      border:1px solid #e6e8ec; border-radius:20px; font-size:11.5px; cursor:pointer;
      transition:all .15s; background:#fff; color:#374151; user-select:none;
    }
    .mm-cat-chip.selected { background:#dbeafe; border-color:#93c5fd; color:#1d4ed8; font-weight:600; }
    .mm-cat-chip:hover { border-color:#93c5fd; }
    .mm-link-override-list { width:100%; display:flex; flex-direction:column; gap:6px; margin-top:8px; }
    .mm-link-override-item { border:1px solid #e6e8ec; border-radius:6px; background:#fff; padding:8px; }
    .mm-link-override-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; }
    .mm-link-override-title { font-size:11.5px; font-weight:600; color:#374151; }
    .mm-link-override-actions { display:flex; gap:6px; align-items:center; }
    .mm-link-mode-badge {
      font-size:10px; font-weight:700; letter-spacing:.02em; text-transform:uppercase;
      padding:2px 6px; border:1px solid #d1d5db; border-radius:999px; background:#f8fafc; color:#64748b;
    }
    .mm-link-mode-badge.is-overridden { background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; }
    .mm-link-mode-badge.is-default { background:#f8fafc; color:#64748b; border-color:#d1d5db; }
    .mm-link-override-row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
    .mm-link-override-row input[type="file"] { flex:1; min-width:180px; }
    .mm-link-override-path {
      width:100%; padding:5px 8px; border:1px solid #d1d5db; border-radius:5px; font-size:12px; background:#f8fafc;
    }

    .mm-available-item {
      display:flex; align-items:center; gap:10px; padding:9px 12px;
      border:1px solid #e6e8ec; border-radius:7px; margin-bottom:8px; background:#fff;
    }
    .mm-available-icon { font-size:18px; flex-shrink:0; }
    .mm-available-thumb {
      width:34px; height:34px; border:1px solid #e6e8ec; border-radius:0; background:#fff;
      display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;
    }
    .mm-available-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
    .mm-thumb-upload-row { display:flex; gap:8px; align-items:center; margin-bottom:8px; flex-wrap:wrap; }
    .mm-thumb-upload-row input[type="file"] { flex:1; min-width:200px; }
    .mm-thumb-path { width:100%; padding:5px 8px; border:1px solid #d1d5db; border-radius:5px; font-size:12px; background:#f8fafc; }
    .mm-available-name { flex:1; font-size:13px; font-weight:600; color:#374151; }
    .mm-empty { text-align:center; padding:30px 16px; color:#9ca3af; font-size:13px; }
  </style>

  <!-- Sidebar -->
  <aside class="admin-sidebar" id="adminSidebar">
    <div class="admin-sidebar-logo">
      <div class="logo-dot">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
      </div>
      PharmaCeris Admin
    </div>
    <nav class="admin-nav" id="adminNav">
      ${NAV_ITEMS.map(
        (n) => `
        <button class="admin-nav-item${n.key === activeTab ? " is-active" : ""}" data-tab="${n.key}">
          ${n.icon} ${esc(n.label)}
        </button>
      `,
      ).join("")}
      <div class="admin-nav-divider"></div>
    </nav>
    <div class="admin-sidebar-bottom">
      <button class="admin-nav-item" id="backToStoreBtn">
        ${ICON.back} Back to Store
      </button>
    </div>
  </aside>

  <!-- Main -->
  <div class="admin-main">
    <header class="admin-topbar">
      <span class="admin-topbar-title" id="adminTopbarTitle">Dashboard</span>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center;">
        <button class="btn btn-neutral btn-sm" id="backToStoreTopBtn">← Store</button>
      </div>
    </header>
    <div class="admin-content" id="adminTabContent"></div>
  </div>

  <!-- Drawer overlay -->
  <div class="admin-overlay" id="adminOverlay"></div>
  <!-- Drawer (used for categories/brands) -->
  <div class="admin-drawer" id="adminDrawer">
    <div class="admin-drawer-head">
      <span class="admin-drawer-title" id="drawerTitle">—</span>
      <button class="btn btn-icon btn-neutral btn-sm" id="drawerCloseBtn">✕</button>
    </div>
    <div class="admin-drawer-body" id="drawerBody"></div>
    <div class="admin-drawer-foot" id="drawerFoot"></div>
  </div>

  <!-- Product full-screen modal -->
  <div class="prod-modal-overlay" id="prodModalOverlay">
    <div class="prod-modal">
      <div class="prod-modal-head">
        <span class="prod-modal-title" id="prodModalTitle">Product</span>
        <div class="prod-tab-bar" id="prodTabBar"></div>
        <button class="prod-modal-close-btn" id="prodModalClose" title="Close">✕</button>
      </div>
      <div class="prod-modal-body" id="prodModalBody"></div>
      <div class="prod-modal-foot">
        <span class="tab-hint" id="prodModalHint"></span>
        <button class="btn btn-neutral" id="prodModalCancel">Cancel</button>
        <button class="btn btn-primary" id="prodModalSave">💾 Save Product</button>
      </div>
    </div>
  </div>
</div>
`;

  /* ─── fetch initial data ─── */
  await Promise.allSettled([
    api.orders
      .list({ page: 1, pageSize: 100 })
      .then((r) => {
        orders = normalizeList(r);
      })
      .catch(() => {}),
    api.products
      .list({ pageSize: 100, isActive: undefined })
      .then((r) => {
        products = normalizeList(r);
      })
      .catch(() => {}),
    api.categories
      .list()
      .then((r) => {
        categories = normalizeList(r);
      })
      .catch(() => {}),
    api.brands
      .list()
      .then((r) => {
        brands = normalizeList(r);
      })
      .catch(() => {}),
    api.ingredients
      .list()
      .then((r) => {
        ingredients = normalizeList(r);
      })
      .catch(() => {}),
    api.attributeTypes
      .list()
      .then((r) => {
        attrTypesList = normalizeList(r);
      })
      .catch(() => {}),
    api.admin
      .getNavigation()
      .then((res) => {
        const items = res?.items;
        if (!Array.isArray(items) || !items.length) return;
        saveMenuConfig(items);
        menuConfig = items;
      })
      .catch(() => {}),
  ]);

  /* ─── wire up nav ─── */
  function setTab(key) {
    activeTab = key;
    outlet.querySelectorAll(".admin-nav-item[data-tab]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.tab === key);
    });
    const item = NAV_ITEMS.find((n) => n.key === key);
    outlet.querySelector("#adminTopbarTitle").textContent = item?.label || "";
    renderTab(key);
  }

  outlet.querySelector("#adminNav").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tab]");
    if (btn) setTab(btn.dataset.tab);
  });
  outlet
    .querySelector("#backToStoreBtn")
    .addEventListener("click", () => navigate("home"));
  outlet
    .querySelector("#backToStoreTopBtn")
    .addEventListener("click", () => navigate("home"));

  /* ─── drawer helpers ─── */
  function openDrawer(title, bodyHtml, footHtml) {
    outlet.querySelector("#drawerTitle").textContent = title;
    outlet.querySelector("#drawerBody").innerHTML = bodyHtml;
    outlet.querySelector("#drawerFoot").innerHTML = footHtml;
    outlet.querySelector("#adminOverlay").classList.add("open");
    outlet.querySelector("#adminDrawer").classList.add("open");
  }
  function setDrawerLoading(isLoading) {
    const body = outlet.querySelector("#drawerBody");
    if (!body) return;
    let overlay = outlet.querySelector("#drawerLoadingOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "drawerLoadingOverlay";
      overlay.style.cssText =
        "position:absolute;inset:0;background:rgba(15,23,42,.35);display:none;align-items:center;justify-content:center;z-index:5;";
      overlay.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;background:#fff;border-radius:10px;padding:10px 14px;border:1px solid #dbe3ef;box-shadow:0 6px 20px rgba(2,6,23,.12);">
          <span style="width:16px;height:16px;border:2px solid #bfdbfe;border-top-color:#2563eb;border-radius:999px;display:inline-block;animation:spin .8s linear infinite;"></span>
          <span style="font-size:12px;color:#334155;font-weight:600;">Saving...</span>
        </div>`;
      outlet.querySelector("#adminDrawer").style.position = "relative";
      outlet.querySelector("#adminDrawer").appendChild(overlay);
    }
    overlay.style.display = isLoading ? "flex" : "none";
  }
  function closeDrawer() {
    outlet.querySelector("#adminOverlay").classList.remove("open");
    outlet.querySelector("#adminDrawer").classList.remove("open");
    setDrawerLoading(false);
  }
  outlet
    .querySelector("#drawerCloseBtn")
    .addEventListener("click", closeDrawer);
  outlet.querySelector("#adminOverlay").addEventListener("click", closeDrawer);

  /* ─── render current tab ─── */
  function renderTab(key) {
    const content = outlet.querySelector("#adminTabContent");
    switch (key) {
      case "dashboard":
        renderDashboard(content);
        break;
      case "orders":
        renderOrders(content);
        break;
      case "products":
        renderProducts(content);
        break;
      case "catalog":
        renderCatalog(content);
        break;
      case "attrTypes":
        renderAttrTypes(content);
        break;
      case "menu":
        renderMenu(content);
        break;
    }
  }

  /* ═══════════════════ DASHBOARD ══════════════════════════════ */
  function renderDashboard(el) {
    const totalRev = orders.reduce(
      (s, o) => s + Number(o.total_amount || o.totalAmount || 0),
      0,
    );
    const pendingCnt = orders.filter(
      (o) => (o.status_id || o.statusId || 1) <= 1,
    ).length;
    const todayOrds = orders.filter((o) => {
      const d = new Date(o.created_at || o.createdAt || 0);
      return d.toDateString() === new Date().toDateString();
    }).length;

    el.innerHTML = `
<div class="admin-stats">
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#dbeafe;">${ICON.orders}</div>
    <div class="stat-card-val">${orders.length}</div>
    <div class="stat-card-label">Total Orders</div>
    <div class="stat-card-sub text-blue">${todayOrds} today</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#d1fae5;">${ICON.products.replace('stroke="currentColor"', 'stroke="#059669"')}</div>
    <div class="stat-card-val">PKR ${fmt(totalRev)}</div>
    <div class="stat-card-label">Gross Revenue</div>
    <div class="stat-card-sub" style="color:#059669;">from all orders</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#fef9c3;">${ICON.orders.replace('stroke="currentColor"', 'stroke="#d97706"')}</div>
    <div class="stat-card-val">${pendingCnt}</div>
    <div class="stat-card-label">Pending Orders</div>
    <div class="stat-card-sub" style="color:#d97706;">needs attention</div>
  </div>
  <div class="stat-card">
    <div class="stat-card-icon" style="background:#ede9fe;">${ICON.products.replace('stroke="currentColor"', 'stroke="#7c3aed"')}</div>
    <div class="stat-card-val">${products.length}</div>
    <div class="stat-card-label">Products</div>
    <div class="stat-card-sub" style="color:#7c3aed;">${categories.length} categories</div>
  </div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
  <div class="admin-card">
    <div class="admin-card-head"><span class="admin-card-title">Sales Chart</span><span style="font-size:11px;color:#9ca3af;">Last 6 months</span></div>
    <div style="padding:16px;"><canvas id="adminSalesChart" height="180"></canvas></div>
  </div>
  <div class="admin-card">
    <div class="admin-card-head"><span class="admin-card-title">Recent Orders</span>
      <button class="btn btn-primary-subtle btn-sm" id="viewAllOrdersBtn">View all</button>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Order #</th><th>Customer</th><th>Status</th><th class="right">Total</th></tr></thead>
        <tbody>
          ${
            orders
              .slice(0, 6)
              .map(
                (o) => `
            <tr>
              <td style="font-weight:600;color:#0d6efd;">${esc(o.order_number || o.orderId || "—")}</td>
              <td>${esc(o.customer_name || o.customerName || "—")}</td>
              <td>${statusBadge(o.status_id || o.statusId, o.status)}</td>
              <td class="right">PKR ${fmt(o.total_amount || o.totalAmount)}</td>
            </tr>
          `,
              )
              .join("") ||
            `<tr><td colspan="4" style="text-align:center;color:#9ca3af;padding:20px;">No orders yet</td></tr>`
          }
        </tbody>
      </table>
    </div>
  </div>
</div>`;

    el.querySelector("#viewAllOrdersBtn")?.addEventListener("click", () =>
      setTab("orders"),
    );

    /* Chart.js */
    (async () => {
      if (typeof Chart === "undefined") {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js";
        document.head.appendChild(s);
        await new Promise((r) => {
          s.onload = r;
        });
      }
      const ctx = el.querySelector("#adminSalesChart");
      if (!ctx) return;
      new Chart(ctx, {
        type: "line",
        data: {
          labels: ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr"],
          datasets: [
            {
              label: "Revenue (PKR)",
              data: [42000, 58000, 51000, 73000, 65000, 89000],
              borderColor: "#0d6efd",
              backgroundColor: "rgba(13,110,253,.08)",
              borderWidth: 2,
              pointRadius: 4,
              fill: true,
              tension: 0.35,
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      });
    })();
  }

  /* ═══════════════════ ORDERS ═════════════════════════════════ */
  function renderOrders(el) {
    let filterStatus = "all";
    let search = "";
    let selectedOrder = null;

    function filteredOrders() {
      return orders.filter((o) => {
        const statusId = Number(o.status_id || o.statusId || 1);
        const sLabel =
          ORDER_STATUSES.find((s) => s.id === statusId)?.label.toLowerCase() ||
          "";
        const matchStatus = filterStatus === "all" || sLabel === filterStatus;
        const q = search.toLowerCase();
        const matchSearch =
          !q ||
          String(o.order_number || o.orderId || "")
            .toLowerCase()
            .includes(q) ||
          String(o.customer_name || o.customerName || "")
            .toLowerCase()
            .includes(q);
        return matchStatus && matchSearch;
      });
    }

    function draw() {
      const list = filteredOrders();
      el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head" style="flex-wrap:wrap;gap:10px;">
    <span class="admin-card-title">Orders (${orders.length})</span>
    <input class="admin-search" id="orderSearch" placeholder="Search by order # or customer…" value="${esc(search)}">
  </div>
  <div style="padding:10px 14px;border-bottom:1px solid #e6e8ec;">
    <div class="tab-bar" id="orderTabBar">
      ${["all", "pending", "confirmed", "shipped", "delivered", "rejected"]
        .map(
          (s) =>
            `<button class="tab-pill${filterStatus === s ? " active" : ""}" data-status="${s}">${s.charAt(0).toUpperCase() + s.slice(1)}</button>`,
        )
        .join("")}
    </div>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Order #</th><th>Date</th><th>Customer</th>
          <th>Phone</th><th>Status</th><th class="right">Total</th><th class="right">Action</th>
        </tr>
      </thead>
      <tbody>
        ${
          list.length
            ? list
                .map((o) => {
                  const statusId = Number(o.status_id || o.statusId || 1);
                  return `
          <tr>
            <td style="font-weight:600;color:#0d6efd;">${esc(o.order_number || o.orderId || "—")}</td>
            <td>${fmtDate(o.created_at || o.createdAt)}</td>
            <td>${esc(o.customer_name || o.customerName || "—")}</td>
            <td>${esc(o.phone || "—")}</td>
            <td>${statusBadge(statusId, o.status)}</td>
            <td class="right" style="font-weight:600;">PKR ${fmt(o.total_amount || o.totalAmount)}</td>
            <td class="right">
              <button class="btn btn-default btn-sm view-order-btn" data-id="${esc(o.id || o.orderId)}">${ICON.eye} View</button>
            </td>
          </tr>`;
                })
                .join("")
            : `<tr><td colspan="7" style="text-align:center;padding:32px;color:#9ca3af;">No orders found</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>

<div class="admin-detail-panel" id="orderDetailPanel"></div>`;

      /* Tab filter */
      el.querySelector("#orderTabBar").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-status]");
        if (!btn) return;
        filterStatus = btn.dataset.status;
        draw();
      });

      /* Search */
      el.querySelector("#orderSearch").addEventListener("input", (e) => {
        search = e.target.value;
        draw();
      });

      /* View order */
      el.querySelectorAll(".view-order-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.id;
          const o = orders.find((x) => String(x.id || x.orderId) === id) || {};
          const panel = el.querySelector("#orderDetailPanel");
          const statusId = Number(o.status_id || o.statusId || 1);
          panel.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
  <span style="font-size:14px;font-weight:700;color:#1a2a4a;">Order ${esc(o.order_number || o.orderId)}</span>
  <button class="btn btn-neutral btn-sm" id="closeDetailBtn">Close</button>
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 24px;">
  <div class="detail-row"><span class="detail-label">Customer</span><span>${esc(o.customer_name || o.customerName || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Phone</span><span>${esc(o.phone || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Email</span><span>${esc(o.email || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Date</span><span>${fmtDate(o.created_at || o.createdAt)}</span></div>
  <div class="detail-row"><span class="detail-label">Payment</span><span>${esc(o.payment_method || o.paymentMethod || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Delivery</span><span>${esc(o.delivery_type || o.deliveryType || "Standard")}</span></div>
  <div class="detail-row" style="grid-column:1/-1"><span class="detail-label">Delivery Address</span><span>${esc(o.address || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Notes</span><span>${esc(o.notes || "—")}</span></div>
  <div class="detail-row"><span class="detail-label">Total</span><strong>PKR ${fmt(o.total_amount || o.totalAmount)}</strong></div>
</div>
<hr style="margin:14px 0;">
<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
  <label style="font-size:12px;font-weight:600;color:#374151;">Update Status:</label>
  <select class="form-select" id="statusSelect" style="width:auto;padding:6px 10px;font-size:13px;">
    ${ORDER_STATUSES.map(
      (s) =>
        `<option value="${s.id}" ${s.id === statusId ? "selected" : ""}>${s.label}</option>`,
    ).join("")}
  </select>
  <button class="btn btn-primary btn-sm" id="saveStatusBtn">Save</button>
  ${
    o.admin_notes !== undefined
      ? `
  <div style="flex-basis:100%;margin-top:8px;">
    <label style="font-size:12px;font-weight:600;color:#374151;display:block;margin-bottom:4px;">Admin Notes</label>
    <textarea id="adminNotesInput" style="width:100%;padding:7px 9px;border:1.5px solid #d1d5db;border-radius:6px;font-size:13px;resize:vertical;min-height:60px;">${esc(o.admin_notes || "")}</textarea>
  </div>`
      : ""
  }
</div>`;

          panel.classList.add("open");
          panel.scrollIntoView({ behavior: "smooth", block: "nearest" });

          panel
            .querySelector("#closeDetailBtn")
            .addEventListener("click", () => {
              panel.classList.remove("open");
            });
          panel
            .querySelector("#saveStatusBtn")
            .addEventListener("click", async () => {
              const newStatusId = Number(
                panel.querySelector("#statusSelect").value,
              );
              const adminNotes =
                panel.querySelector("#adminNotesInput")?.value || "";
              try {
                await api.orders.updateStatus(o.id || o.orderId, newStatusId);
                /* Update local state */
                const local = orders.find(
                  (x) => String(x.id || x.orderId) === id,
                );
                if (local) {
                  local.status_id = newStatusId;
                  local.admin_notes = adminNotes;
                }
                showToast("Order status updated!", "success");
                draw();
              } catch (err) {
                showToast(err?.message || "Order update failed.", "error");
              }
            });
        });
      });
    }

    draw();
  }

  /* ═══════════════════ PRODUCTS ═══════════════════════════════ */
  function renderProducts(el) {
    let search = "";
    let filterCat = "";

    function filtered() {
      return products.filter((p) => {
        const q = search.toLowerCase();
        const matchQ =
          !q ||
          p.name?.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q);
        const matchCat = !filterCat || String(p.category_id) === filterCat;
        return matchQ && matchCat;
      });
    }

    function draw() {
      const list = filtered();
      el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">Products (${products.length})</span>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <input class="admin-search" id="prodSearch" placeholder="Search name or SKU…" value="${esc(search)}">
      <select class="admin-search" id="prodCatFilter" style="width:auto;">
        <option value="">All categories</option>
        ${categories.map((c) => `<option value="${c.id}" ${filterCat === String(c.id) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
      </select>
      <button class="btn btn-primary btn-sm" id="addProductBtn">${ICON.plus} Add Product</button>
    </div>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr><th>Name</th><th>Category</th><th>Brand</th>
            <th class="right">Variants</th>
            <th>Active</th><th class="right">Actions</th></tr>
      </thead>
      <tbody>
        ${
          list.length
            ? list
                .map((p) => {
                  const cat = categories.find((c) => c.id === p.category_id);
                  const brand = brands.find((b) => b.id === p.brand_id);
                  const variants = p.variants || [];
                  const skuList = variants
                    .map((v) => v.sku)
                    .filter(Boolean)
                    .slice(0, 2)
                    .join(", ");
                  return `
          <tr>
            <td>
              <div style="font-weight:600;font-size:13px;">${esc(p.name)}</div>
              ${skuList ? `<div style="font-size:11px;color:#9ca3af;font-family:monospace;">${esc(skuList)}${variants.length > 2 ? ` +${variants.length - 2} more` : ""}</div>` : `<div style="font-size:11px;color:#d1d5db;">no variants yet</div>`}
            </td>
            <td><span class="badge badge-neutral">${esc(cat?.name || p.category || "—")}</span></td>
            <td>${esc(brand?.name || p.brand || "—")}</td>
            <td class="right">
              <span class="badge ${variants.length ? "badge-blue" : "badge-neutral"}">${variants.length} variant${variants.length !== 1 ? "s" : ""}</span>
            </td>
            <td><span class="badge ${p.is_active !== false ? "badge-green" : "badge-neutral"}">${p.is_active !== false ? "Yes" : "No"}</span></td>
            <td class="right" style="white-space:nowrap;">
              <button class="btn btn-default btn-sm edit-prod-btn" data-id="${p.id}" style="margin-right:4px;">${ICON.edit}</button>
              <button class="btn btn-sm" style="border:1px solid #fca5a5;color:#ef4444;" data-id="${p.id}" data-name="${esc(p.name)}">${ICON.trash}</button>
            </td>
          </tr>`;
                })
                .join("")
            : `<tr><td colspan="6" style="text-align:center;padding:32px;color:#9ca3af;">No products found</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>`;

      el.querySelector("#prodSearch").addEventListener("input", (e) => {
        search = e.target.value;
        draw();
      });
      el.querySelector("#prodCatFilter").addEventListener("change", (e) => {
        filterCat = e.target.value;
        draw();
      });

      el.querySelector("#addProductBtn").addEventListener("click", () =>
        openProductDrawer(null),
      );

      el.querySelectorAll(".edit-prod-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = products.find((x) => String(x.id) === btn.dataset.id);
          if (p) openProductDrawer(p);
        });
      });

      el.querySelectorAll("[data-id][data-name]").forEach((btn) => {
        if (!btn.classList.contains("edit-prod-btn")) {
          btn.addEventListener("click", async () => {
            if (!confirm(`Delete "${btn.dataset.name}"?`)) return;
            try {
              await api.products.delete(btn.dataset.id);
              products = products.filter(
                (p) => String(p.id) !== btn.dataset.id,
              );
              showToast("Product deleted.", "success");
              draw();
            } catch {
              showToast("Delete failed (backend not reachable).", "error");
            }
          });
        }
      });
    }

    draw();

    /* ── Product full-screen modal (variants hold attributes + pricing) ── */
    async function openProductDrawer(row) {
      const isEdit = !!row;
      let product = row;
      if (isEdit && row?.id) {
        try {
          product = await api.products.get(row.id);
        } catch {
          showToast("Could not load product for editing.", "error");
          return;
        }
      }

      const modalOverlay = outlet.querySelector("#prodModalOverlay");
      const modalBody = outlet.querySelector("#prodModalBody");
      const modalTitle = outlet.querySelector("#prodModalTitle");
      const modalHint = outlet.querySelector("#prodModalHint");
      const tabBar = outlet.querySelector("#prodTabBar");

      modalTitle.textContent = isEdit
        ? `Edit: ${product.name}`
        : "Add New Product";
      modalHint.textContent =
        "Tip: Price is the customer selling amount; trade price is for distributors. SKUs are always auto-generated from slug + variant attributes.";
      const existingPrimaryImage =
        product?.primary_image ||
        product?.primaryImage ||
        product?.primary_image_url ||
        product?.primaryImageUrl ||
        product?.image_url ||
        product?.imageUrl ||
        product?.images?.find((i) => i?.is_primary || i?.isPrimary)
          ?.image_url ||
        product?.images?.find((i) => i?.is_primary || i?.isPrimary)?.imageUrl ||
        product?.images?.[0]?.image_url ||
        product?.images?.[0]?.imageUrl ||
        "";

      const state = {
        activeTab: "basic",
        basicDraft: {
          name: product?.name || "",
          slug: product?.slug || "",
          description: product?.description || "",
          category_id: product?.category_id ?? "",
          brand_id: product?.brand_id ?? "",
          is_active: product?.is_active !== false,
        },
        showMrp: product?.show_mrp ?? product?.showMrp ?? false,
        discountEnabled:
          product?.discount_enabled ?? product?.discountEnabled ?? false,
        imageRows: (product?.images || []).length
          ? [...product.images]
              .map((i) => ({
                image_url: i.image_url || i.imageUrl || "",
                alt_text: i.alt_text || i.altText || "",
                is_primary: i.is_primary ?? i.isPrimary ?? false,
                display_order: i.display_order ?? i.displayOrder ?? 999,
              }))
              .sort(
                (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999),
              )
          : [
              {
                image_url: existingPrimaryImage,
                alt_text: product?.name || "",
                is_primary: true,
                display_order: 1,
              },
            ],
        variantRows: (product?.variants || []).map((v) => ({
          id: v.id || null,
          sku: v.sku || "",
          price: v.price ?? v.mrp ?? "",
          trade_price: v.tradePrice ?? v.trade_price ?? v.tp ?? "",
          stock_quantity: v.stock_quantity ?? v.stockQuantity ?? 0,
          is_active: v.is_active !== false,
          attrs: (v.attrs || v.attributes || []).map((a) => ({
            attribute_type_id: a.attribute_type_id || a.attributeTypeId || "",
            attribute_value_id:
              a.attribute_value_id || a.attributeValueId || "",
            free_value: String(
              a.value ?? a.customValue ?? a.textValue ?? a.displayValue ?? "",
            ),
          })),
        })),
        ingredientRows: (product?.ingredients || []).map((i) => ({
          ingredient_id: i.ingredient_id || "",
          concentration: i.concentration || "",
          display_order: i.display_order ?? "",
        })),
      };

      const tabDefs = [
        { key: "basic", label: "Basic Info" },
        { key: "images", label: "Images" },
        { key: "variants", label: "Variants" },
        { key: "ingredients", label: "Ingredients" },
      ];

      const RESERVED_PRICING_ATTR_NAMES = new Set([
        "mrp",
        "tp",
        "price",
        "base_price",
        "sale_price",
      ]);

      function tabButtonHtml(t) {
        return `<button class="prod-tab${state.activeTab === t.key ? " active" : ""}" data-tab="${t.key}" type="button">${t.label}</button>`;
      }

      function variantAttrValueCell(a, ai, idx, attrTypes) {
        const tid = Number(a.attribute_type_id);
        const typeObj = tid
          ? attrTypes.types.find((t) => Number(t.id) === tid)
          : null;
        const opts = attrTypes.valuesMap.get(tid) || [];
        const kind = variantAttributeUiKind(typeObj);
        if (!tid) {
          return `<select data-act="variant:attrVal" data-vidx="${idx}" data-aidx="${ai}" disabled><option value="">— Value —</option></select>`;
        }
        if (kind === "select") {
          return `<select data-act="variant:attrVal" data-vidx="${idx}" data-aidx="${ai}" title="Predefined options for this attribute type">
                    <option value="">— Value —</option>
                    ${opts.map((vv) => `<option value="${vv.id}" ${Number(a.attribute_value_id) === Number(vv.id) ? "selected" : ""}>${esc(vv.display_name || vv.value)}</option>`).join("")}
                  </select>`;
        }
        if (kind === "number") {
          return `<input type="number" step="any" inputmode="decimal" data-act="variant:attrFree" data-vidx="${idx}" data-aidx="${ai}" value="${esc(a.free_value)}" placeholder="Number">`;
        }
        if (kind === "boolean") {
          const on =
            String(a.free_value ?? "").toLowerCase() === "true" ||
            String(a.free_value) === "1";
          return `<label class="form-check" style="display:flex;align-items:center;gap:8px;margin:0;flex:1;cursor:pointer;">
                    <input type="checkbox" data-act="variant:attrBoolChk" data-vidx="${idx}" data-aidx="${ai}" ${on ? "checked" : ""}>
                    <span style="font-size:12.5px;color:#374151;">Yes</span>
                  </label>`;
        }
        if (kind === "date") {
          return `<input type="date" data-act="variant:attrFree" data-vidx="${idx}" data-aidx="${ai}" value="${esc(a.free_value)}">`;
        }
        const minL = typeObj?.min_length ?? typeObj?.minLength;
        const maxL = typeObj?.max_length ?? typeObj?.maxLength;
        const minNum =
          minL != null && minL !== "" && Number.isFinite(Number(minL))
            ? Number(minL)
            : null;
        const maxNum =
          maxL != null && maxL !== "" && Number.isFinite(Number(maxL))
            ? Number(maxL)
            : null;
        const minAttr =
          minNum != null && minNum >= 0 ? `minlength="${minNum}"` : "";
        const maxAttr =
          maxNum != null && maxNum > 0 ? `maxlength="${maxNum}"` : "";
        return `<input type="text" data-act="variant:attrFree" data-vidx="${idx}" data-aidx="${ai}" value="${esc(a.free_value)}" placeholder="Text" ${minAttr} ${maxAttr}>`;
      }

      function variantCardHtml(v, idx, attrTypes, slugForSku) {
        const slug = slugifySegment(slugForSku || "");
        const skuPreview = previewVariantSku(slug || "prd", v.attrs);
        return `
        <div class="variant-card" data-vidx="${idx}">
          <div class="variant-card-head">
            <strong style="font-size:12.5px;color:#1a2a4a;">Variant ${idx + 1}</strong>
            <button class="btn btn-sm" style="border:1px solid #fca5a5;color:#ef4444;" data-act="variant:del" data-vidx="${idx}" type="button">${ICON.trash}</button>
          </div>
          <div class="variant-card-body">

            <!-- SKU row (read-only preview; server generates on save) -->
            <div class="form-group form-full" style="margin-bottom:10px;">
              <label>SKU <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">auto</span></label>
              <input data-act="variant:sku" data-vidx="${idx}" value="${esc(skuPreview)}" readonly
                style="flex:1;font-family:monospace;font-size:12.5px;background:#f1f5f9;cursor:default;" placeholder="auto-generated">
            </div>

            <!-- Pricing + stock -->
            <div class="form-grid">
              <div class="form-group">
                <label>Price — selling (PKR)</label>
                <input data-act="variant:price" data-vidx="${idx}" type="number" step="0.01" value="${esc(v.price)}" placeholder="e.g. 7500">
              </div>
              <div class="form-group">
                <label>Trade price — distributor (PKR)</label>
                <input data-act="variant:trade" data-vidx="${idx}" type="number" step="0.01" value="${esc(v.trade_price)}" placeholder="e.g. 6000">
              </div>
              ${
                state.discountEnabled
                  ? `
              <div class="form-group">
                <label>Margin preview (vs trade)</label>
                <input type="text" value="${(() => {
                  const sell = Number(v.price || 0);
                  const trade = Number(v.trade_price || 0);
                  if (!sell || trade <= 0 || trade >= sell) return "—";
                  const pct = Math.round(((sell - trade) / sell) * 100);
                  return `${pct}% margin`;
                })()}" readonly style="background:#f8fafc;">
              </div>`
                  : ""
              }
              <div class="form-group">
                <label>Stock Quantity</label>
                <input data-act="variant:stock" data-vidx="${idx}" type="number" value="${esc(v.stock_quantity)}">
              </div>
              <div class="form-group">
                <label>Is Active</label>
                <div class="toggle-wrap" style="margin-top:6px;">
                  <label class="toggle"><input type="checkbox" data-act="variant:active" data-vidx="${idx}" ${v.is_active ? "checked" : ""}><span class="toggle-slider"></span></label>
                </div>
              </div>
            </div>

            <!-- Defining attributes (variant-creating types only) -->
            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed #e6e8ec;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:12px;font-weight:700;color:#374151;">Defining Attributes</span>
                <button class="btn btn-neutral btn-sm" data-act="variant:addAttr" data-vidx="${idx}" type="button">${ICON.plus} Add</button>
              </div>
              ${
                attrTypes.types.length === 0
                  ? `<p style="font-size:12px;color:#9ca3af;margin:0;">No attribute types defined yet. Go to the <strong>Attribute Types</strong> tab to add some.</p>`
                  : (v.attrs || []).length === 0
                    ? `<p style="font-size:12px;color:#9ca3af;margin:0;">Click <strong>+ Add</strong> to define what makes this variant unique (e.g. Volume = 200ml).</p>`
                    : ""
              }
              ${(v.attrs || [])
                .map(
                  (a, ai) => `
                <div class="variant-row" style="margin-bottom:6px;">
                  <select data-act="variant:attrType" data-vidx="${idx}" data-aidx="${ai}">
                    <option value="">— Type —</option>
                    ${attrTypes.types.map((t) => `<option value="${t.id}" ${Number(a.attribute_type_id) === Number(t.id) ? "selected" : ""}>${esc(t.displayName)}</option>`).join("")}
                  </select>
                  ${variantAttrValueCell(a, ai, idx, attrTypes)}
                  <button class="row-del-btn" data-act="variant:delAttr" data-vidx="${idx}" data-aidx="${ai}" type="button">${ICON.trash}</button>
                </div>
              `,
                )
                .join("")}
            </div>

          </div>
        </div>`;
      }

      /* ── Auto-generation helpers ──────────────────────────────── */
      function generateSlug(name) {
        return (name || "")
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/[\s_]+/g, "-")
          .replace(/^-+|-+$/g, "");
      }

      async function getAttrMeta() {
        const allTypes = normalizeList(
          await api.attributeTypes.list().catch(() => []),
        );
        const types = allTypes.filter((t) => {
          const normalizedName = String(t?.name || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_");
          return !RESERVED_PRICING_ATTR_NAMES.has(normalizedName);
        });
        const valuesMap = new Map();
        await Promise.all(
          types.map(async (t) => {
            const vals = normalizeList(
              await api.attributeTypes.valuesByType(t.id).catch(() => []),
            );
            valuesMap.set(Number(t.id), vals);
          }),
        );
        return { types, valuesMap };
      }

      const attrTypes = await getAttrMeta();
      normalizeLoadedVariantAttrs(state.variantRows, attrTypes);

      function renderTabs() {
        tabBar.innerHTML = tabDefs.map(tabButtonHtml).join("");
        tabBar.querySelectorAll("[data-tab]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.activeTab = btn.dataset.tab;
            renderTabs();
            renderBody();
          });
        });
      }

      function renderBody() {
        if (state.activeTab === "basic") {
          const initSlug =
            state.basicDraft.slug || generateSlug(state.basicDraft.name || "");
          modalBody.innerHTML = `
<form id="productForm">
  <div class="form-grid">

    <div class="form-group form-full">
      <label>Product Name * <span class="field-help">Keep generic (e.g. range name). Variant titles are built from attributes.</span></label>
      <input name="name" id="nameInput" value="${esc(state.basicDraft.name || "")}" required placeholder="e.g. Pharmaceris H Stimupurin Shampoo">
    </div>

    <div class="form-group">
      <label>Is Active</label>
      <div class="toggle-wrap" style="margin-top:6px;">
        <label class="toggle"><input type="checkbox" name="is_active" ${state.basicDraft.is_active ? "checked" : ""}><span class="toggle-slider"></span></label>
        <span style="font-size:12px;">Visible in store</span>
      </div>
    </div>

    <div class="form-group">
      <label>Show reference price on storefront</label>
      <div class="toggle-wrap" style="margin-top:6px;">
        <label class="toggle"><input type="checkbox" name="show_mrp" ${state.showMrp ? "checked" : ""}><span class="toggle-slider"></span></label>
        <span style="font-size:12px;">Legacy display flag for strike-through pricing when a second public price exists</span>
      </div>
    </div>

    <div class="form-group">
      <label>Enable discount / promo UI</label>
      <div class="toggle-wrap" style="margin-top:6px;">
        <label class="toggle"><input type="checkbox" name="discount_enabled" ${state.discountEnabled ? "checked" : ""}><span class="toggle-slider"></span></label>
        <span style="font-size:12px;">Admin margin preview; storefront promos when two public prices are configured</span>
      </div>
    </div>

    <div class="form-group form-full">
      <label>URL Slug
        <span class="auto-badge" id="slugBadge" style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:20px;margin-left:5px;background:#dbeafe;color:#1d4ed8;">${!isEdit || !state.basicDraft.slug ? "auto" : "saved"}</span>
      </label>
      <div style="display:flex;gap:6px;align-items:center;">
        <input name="slug" id="slugInput" value="${esc(initSlug)}"
          readonly style="flex:1;background:#f1f5f9;cursor:default;font-family:monospace;font-size:12.5px;"
          placeholder="auto-generated from name" data-manual="${!!(isEdit && product?.slug)}">
        <button type="button" id="slugEditBtn" class="btn btn-sm btn-neutral" title="Override slug manually">✏️</button>
      </div>
      <span style="font-size:11px;color:#6b7280;margin-top:3px;display:block;">yourstore.com/<strong id="slugPreview">${esc(initSlug)}</strong></span>
    </div>

    <div class="form-group"><label>Category *</label><select name="category_id" required><option value="">Select category</option>${categories.map((c) => `<option value="${c.id}" ${Number(c.id) === Number(state.basicDraft.category_id) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div>
    <div class="form-group"><label>Brand *</label><select name="brand_id" id="brandSelect" required><option value="">Select brand</option>${brands.map((b) => `<option value="${b.id}" ${Number(b.id) === Number(state.basicDraft.brand_id) ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>
    <div class="form-group form-full"><label>Description</label><textarea name="description" rows="5" placeholder="Product details, usage instructions, key benefits…">${esc(state.basicDraft.description || "")}</textarea></div>
  </div>
</form>`;
        }

        if (state.activeTab === "images") {
          modalBody.innerHTML = `
<div class="notice-box notice-info" style="margin-bottom:12px;">
  Select product images here. On Save, files auto-upload and relative paths are saved to DB.
</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
  <strong style="font-size:13px;">Product Images</strong>
  <button class="btn btn-neutral btn-sm" id="addImageBtn" type="button">${ICON.plus} Add Image</button>
</div>
<div id="imagesWrap">
  ${state.imageRows
    .map(
      (img, idx) => `
    <div class="image-card ${img.is_primary ? "is-primary" : ""}" data-iidx="${idx}">
      <div style="display:flex;gap:10px;align-items:flex-start;">
        <app-thumbnail data-act="img:thumb" data-iidx="${idx}" src="${esc(img.tempPreviewUrl || toPreviewUrl(img.image_url || ""))}" alt="Product image" size="88" fit="cover" is-close-button="true"></app-thumbnail>
        <div style="flex:1;">
          <div class="form-group" style="margin-bottom:8px;">
            <label>Image</label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;"><input type="file" accept="${fileAccept}" data-act="img:file" data-iidx="${idx}" style="flex:1;min-width:200px;"></div>
            <input value="${esc(img.image_url || "")}" data-act="img:path" data-iidx="${idx}" placeholder="Uploaded relative path" readonly style="margin-top:6px;background:#f8fafc;">
          </div>
          <div class="form-grid">
            <div class="form-group"><label>Alt Text</label><input value="${esc(img.alt_text || "")}" data-act="img:alt" data-iidx="${idx}"></div>
            <div class="form-group"><label>Display Order</label><input type="number" value="${esc(img.display_order ?? idx + 1)}" data-act="img:order" data-iidx="${idx}"></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;">
            <button class="btn btn-sm ${img.is_primary ? "btn-primary" : "btn-neutral"}" data-act="img:primary" data-iidx="${idx}" type="button">${img.is_primary ? "Primary ✓" : "Set Primary"}</button>
            <button class="btn btn-sm" style="border:1px solid #fca5a5;color:#ef4444;" data-act="img:del" data-iidx="${idx}" type="button">${ICON.trash}</button>
          </div>
        </div>
      </div>
    </div>
  `,
    )
    .join("")}
</div>`;
        }

        if (state.activeTab === "variants") {
          const slugForSku =
            state.basicDraft.slug || generateSlug(state.basicDraft.name || "");
          modalBody.innerHTML = `
<div class="notice-box notice-info" style="margin-bottom:12px;">
  <strong>Each variant = one purchasable line.</strong> SKU is always generated from the product slug + attribute type/value IDs. Set <strong>Price</strong> (customer) and <strong>Trade price</strong> (distributor) per variant. Add attributes (size, volume, pack, etc.) per variant.
</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
  <strong style="font-size:13px;">Variants</strong>
  <button class="btn btn-neutral btn-sm" id="addVariantBtn" type="button">${ICON.plus} Add Variant</button>
</div>
${state.variantRows.length === 0 ? `<p style="color:#9ca3af;font-size:13px;text-align:center;padding:16px 0;">No variants yet. Click <strong>+ Add Variant</strong> to create the first one.<br><span style="font-size:11.5px;">Even a single-size product needs at least one variant to hold its SKU and price.</span></p>` : ""}
<div id="variantsWrap">
  ${state.variantRows.map((v, idx) => variantCardHtml(v, idx, attrTypes, slugForSku)).join("")}
</div>`;
        }

        if (state.activeTab === "ingredients") {
          modalBody.innerHTML = `
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
  <strong style="font-size:13px;">Ingredients</strong>
  <button class="btn btn-neutral btn-sm" id="addIngBtn" type="button">${ICON.plus} Add Ingredient</button>
</div>
<div id="ingsWrap">
  ${state.ingredientRows
    .map(
      (r, idx) => `
    <div class="ing-row">
      <select data-act="ing:id" data-iidx="${idx}">
        <option value="">Select ingredient</option>
        ${ingredients.map((x) => `<option value="${x.id}" ${Number(r.ingredient_id) === Number(x.id) ? "selected" : ""}>${esc(x.name)}</option>`).join("")}
      </select>
      <input data-act="ing:conc" data-iidx="${idx}" placeholder="Concentration (e.g. 2%)" value="${esc(r.concentration || "")}">
      <input data-act="ing:ord" data-iidx="${idx}" placeholder="Order" type="number" value="${esc(r.display_order ?? idx + 1)}" style="max-width:80px;">
      <button class="row-del-btn" data-act="ing:del" data-iidx="${idx}" type="button">${ICON.trash}</button>
    </div>
  `,
    )
    .join("")}
</div>`;
        }

        bindBodyEvents(attrTypes);
      }

      function bindBodyEvents(attrTypes) {
        const qAll = (sel) => [...modalBody.querySelectorAll(sel)];

        /* ── Auto-gen: name → slug ───────────────────────────────── */
        const nameInput = modalBody.querySelector("#nameInput");
        const slugInput = modalBody.querySelector("#slugInput");
        const slugBadge = modalBody.querySelector("#slugBadge");
        const slugPreview = modalBody.querySelector("#slugPreview");

        nameInput?.addEventListener("input", (e) => {
          state.basicDraft.name = e.target.value;
          if (slugInput && slugInput.dataset.manual !== "true") {
            const slug = generateSlug(e.target.value);
            state.basicDraft.slug = slug;
            slugInput.value = slug;
            if (slugBadge) {
              slugBadge.textContent = "auto";
              slugBadge.style.background = "#dbeafe";
              slugBadge.style.color = "#1d4ed8";
            }
            if (slugPreview) slugPreview.textContent = slug;
            if (state.activeTab === "variants") renderBody();
          }
        });

        modalBody
          .querySelector("#slugEditBtn")
          ?.addEventListener("click", () => {
            const locked = slugInput.readOnly;
            slugInput.readOnly = !locked;
            slugInput.style.background = locked ? "" : "#f1f5f9";
            slugInput.style.cursor = locked ? "" : "default";
            modalBody.querySelector("#slugEditBtn").textContent = locked
              ? "🔒"
              : "✏️";
            if (locked) {
              slugInput.dataset.manual = "true";
              if (slugBadge) {
                slugBadge.textContent = "edited";
                slugBadge.style.background = "#fef9c3";
                slugBadge.style.color = "#92400e";
              }
              slugInput.focus();
            } else {
              slugInput.dataset.manual = "false";
              const slug = generateSlug(nameInput?.value || "");
              state.basicDraft.slug = slug;
              slugInput.value = slug;
              if (slugBadge) {
                slugBadge.textContent = "auto";
                slugBadge.style.background = "#dbeafe";
                slugBadge.style.color = "#1d4ed8";
              }
              if (slugPreview) slugPreview.textContent = slug;
            }
            if (state.activeTab === "variants") renderBody();
          });

        /* Keep slug preview in sync when manually editing */
        slugInput?.addEventListener("input", (e) => {
          state.basicDraft.slug = e.target.value;
          if (slugPreview) slugPreview.textContent = e.target.value;
          if (state.activeTab === "variants") renderBody();
        });

        modalBody
          .querySelector('[name="category_id"]')
          ?.addEventListener("change", (e) => {
            state.basicDraft.category_id = e.target.value;
          });
        modalBody
          .querySelector('[name="brand_id"]')
          ?.addEventListener("change", (e) => {
            state.basicDraft.brand_id = e.target.value;
          });
        modalBody
          .querySelector('[name="description"]')
          ?.addEventListener("input", (e) => {
            state.basicDraft.description = e.target.value;
          });
        modalBody
          .querySelector('[name="is_active"]')
          ?.addEventListener("change", (e) => {
            state.basicDraft.is_active = e.target.checked;
          });

        const showMrpInput = modalBody.querySelector('[name="show_mrp"]');
        const discountEnabledInput = modalBody.querySelector(
          '[name="discount_enabled"]',
        );
        showMrpInput?.addEventListener("change", (e) => {
          state.showMrp = !!e.target.checked;
          if (state.activeTab === "variants") renderBody();
        });
        discountEnabledInput?.addEventListener("change", (e) => {
          state.discountEnabled = !!e.target.checked;
          if (state.activeTab === "variants") renderBody();
        });

        qAll('[data-act="img:file"]').forEach((i) =>
          i.addEventListener("change", (e) => {
            const idx = Number(i.dataset.iidx);
            const file = e.target.files?.[0] || null;
            if (!state.imageRows[idx]) return;
            state.imageRows[idx]._file = file;
            if (file) {
              state.imageRows[idx].tempPreviewUrl = URL.createObjectURL(file);
            } else {
              state.imageRows[idx].tempPreviewUrl = "";
            }
            renderBody();
          }),
        );
        qAll('[data-act="img:thumb"]').forEach((t) =>
          t.addEventListener("thumbnail:close", async () => {
            const idx = Number(t.dataset.iidx);
            const row = state.imageRows[idx];
            if (!row) return;
            const oldPath = String(row.image_url || "").trim();
            if (isManagedUploadPath(oldPath)) {
              try {
                await api.uploads.deleteImage(oldPath);
              } catch (err) {
                showToast(
                  err?.message || "Could not delete image file.",
                  "error",
                );
                return;
              }
            }
            row._file = null;
            row.tempPreviewUrl = "";
            row.image_url = "";
            renderBody();
          }),
        );
        qAll('[data-act="img:alt"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.imageRows[Number(i.dataset.iidx)].alt_text = e.target.value;
          }),
        );
        qAll('[data-act="img:order"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.imageRows[Number(i.dataset.iidx)].display_order = Number(
              e.target.value || 0,
            );
          }),
        );
        qAll('[data-act="img:primary"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.iidx);
            state.imageRows = state.imageRows.map((x, i) => ({
              ...x,
              is_primary: i === idx,
            }));
            renderBody();
          }),
        );
        qAll('[data-act="img:del"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            state.imageRows.splice(Number(btn.dataset.iidx), 1);
            if (
              !state.imageRows.some((i) => i.is_primary) &&
              state.imageRows[0]
            )
              state.imageRows[0].is_primary = true;
            renderBody();
          }),
        );
        modalBody
          .querySelector("#addImageBtn")
          ?.addEventListener("click", () => {
            state.imageRows.push({
              image_url: "",
              alt_text: "",
              is_primary: state.imageRows.length === 0,
              display_order: state.imageRows.length + 1,
            });
            renderBody();
          });

        modalBody
          .querySelector("#addVariantBtn")
          ?.addEventListener("click", () => {
            state.variantRows.push({
              id: null,
              sku: "",
              price: "",
              trade_price: "",
              stock_quantity: 0,
              is_active: true,
              attrs: [],
            });
            renderBody();
          });
        qAll('[data-act="variant:del"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            state.variantRows.splice(Number(btn.dataset.vidx), 1);
            renderBody();
          }),
        );
        qAll('[data-act="variant:price"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.variantRows[Number(i.dataset.vidx)].price = e.target.value;
          }),
        );
        qAll('[data-act="variant:trade"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.variantRows[Number(i.dataset.vidx)].trade_price =
              e.target.value;
          }),
        );
        qAll('[data-act="variant:stock"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.variantRows[Number(i.dataset.vidx)].stock_quantity = Number(
              e.target.value || 0,
            );
          }),
        );
        qAll('[data-act="variant:active"]').forEach((i) =>
          i.addEventListener("change", (e) => {
            state.variantRows[Number(i.dataset.vidx)].is_active =
              e.target.checked;
          }),
        );

        qAll('[data-act="variant:addAttr"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            state.variantRows[Number(btn.dataset.vidx)].attrs.push({
              attribute_type_id: "",
              attribute_value_id: "",
              free_value: "",
            });
            renderBody();
          }),
        );
        qAll('[data-act="variant:delAttr"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            state.variantRows[Number(btn.dataset.vidx)].attrs.splice(
              Number(btn.dataset.aidx),
              1,
            );
            renderBody();
          }),
        );
        qAll('[data-act="variant:attrType"]').forEach((sel) =>
          sel.addEventListener("change", (e) => {
            const v = state.variantRows[Number(sel.dataset.vidx)];
            const row = v.attrs[Number(sel.dataset.aidx)];
            row.attribute_type_id = e.target.value
              ? Number(e.target.value)
              : "";
            row.attribute_value_id = "";
            row.free_value = "";
            if (e.target.value) {
              const tid = Number(e.target.value);
              const t = attrTypes.types.find((x) => Number(x.id) === tid);
              if (variantAttributeUiKind(t) === "boolean")
                row.free_value = "false";
            }
            renderBody();
          }),
        );
        qAll('[data-act="variant:attrVal"]').forEach((sel) =>
          sel.addEventListener("change", (e) => {
            const vidx = Number(sel.dataset.vidx);
            state.variantRows[vidx].attrs[
              Number(sel.dataset.aidx)
            ].attribute_value_id = e.target.value ? Number(e.target.value) : "";
            renderBody();
          }),
        );
        qAll('[data-act="variant:attrFree"]').forEach((inp) =>
          inp.addEventListener("input", (e) => {
            state.variantRows[Number(inp.dataset.vidx)].attrs[
              Number(inp.dataset.aidx)
            ].free_value = e.target.value;
          }),
        );
        qAll('[data-act="variant:attrBoolChk"]').forEach((chk) =>
          chk.addEventListener("change", (e) => {
            const vidx = Number(chk.dataset.vidx);
            const aidx = Number(chk.dataset.aidx);
            state.variantRows[vidx].attrs[aidx].free_value = e.target.checked
              ? "true"
              : "false";
            state.variantRows[vidx].attrs[aidx].attribute_value_id = "";
          }),
        );

        modalBody.querySelector("#addIngBtn")?.addEventListener("click", () => {
          state.ingredientRows.push({
            ingredient_id: "",
            concentration: "",
            display_order: state.ingredientRows.length + 1,
          });
          renderBody();
        });
        qAll('[data-act="ing:del"]').forEach((btn) =>
          btn.addEventListener("click", () => {
            state.ingredientRows.splice(Number(btn.dataset.iidx), 1);
            renderBody();
          }),
        );
        qAll('[data-act="ing:id"]').forEach((i) =>
          i.addEventListener("change", (e) => {
            state.ingredientRows[Number(i.dataset.iidx)].ingredient_id =
              Number(e.target.value || 0) || "";
          }),
        );
        qAll('[data-act="ing:conc"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.ingredientRows[Number(i.dataset.iidx)].concentration =
              e.target.value;
          }),
        );
        qAll('[data-act="ing:ord"]').forEach((i) =>
          i.addEventListener("input", (e) => {
            state.ingredientRows[Number(i.dataset.iidx)].display_order = Number(
              e.target.value || 0,
            );
          }),
        );
      }

      renderTabs();
      renderBody();

      function closeProductModal() {
        modalOverlay.classList.remove("open");
      }
      outlet.querySelector("#prodModalClose").onclick = closeProductModal;
      outlet.querySelector("#prodModalCancel").onclick = closeProductModal;
      modalOverlay.classList.add("open");

      outlet.querySelector("#prodModalSave").onclick = async () => {
        const basicForm = outlet.querySelector("#productForm");
        if (basicForm) {
          if (!basicForm.checkValidity()) {
            basicForm.reportValidity();
            state.activeTab = "basic";
            renderTabs();
            renderBody();
            tabBar
              .querySelectorAll("[data-tab]")
              .forEach((b) =>
                b.classList.toggle("active", b.dataset.tab === "basic"),
              );
            return;
          }
          state.basicDraft.name = (
            basicForm.querySelector("#nameInput")?.value ?? ""
          ).trim();
          state.basicDraft.slug = (
            basicForm.querySelector("#slugInput")?.value ?? ""
          ).trim();
          state.basicDraft.description = (
            basicForm.querySelector('[name="description"]')?.value ?? ""
          ).trim();
          state.basicDraft.category_id =
            basicForm.querySelector('[name="category_id"]')?.value ?? "";
          state.basicDraft.brand_id =
            basicForm.querySelector('[name="brand_id"]')?.value ?? "";
          state.basicDraft.is_active =
            basicForm.querySelector('[name="is_active"]')?.checked !== false;
          const sm = basicForm.querySelector('[name="show_mrp"]');
          const de = basicForm.querySelector('[name="discount_enabled"]');
          if (sm) state.showMrp = sm.checked;
          if (de) state.discountEnabled = de.checked;
        }

        const nameVal = (state.basicDraft.name || "").trim();
        if (!nameVal) {
          showToast("Product name is required.", "error");
          state.activeTab = "basic";
          renderTabs();
          renderBody();
          return;
        }

        if (
          !validateVariantAttributesBeforeSave(
            state.variantRows,
            attrTypes,
            showToast,
          )
        )
          return;

        // Single-flow UX: selected image files are uploaded on Save.
        for (const row of state.imageRows) {
          if (row?._file) {
            const result = await api.uploads.uploadImage(row._file, {
              folder: "products",
            });
            const relativePath = result?.relativePath || "";
            row.image_url = relativePath;
            row._file = null;
            row.tempPreviewUrl = "";
          }
        }
        const slugVal =
          (state.basicDraft.slug || "").trim() || generateSlug(nameVal) || null;
        const payload = {
          name: nameVal,
          slug: slugVal,
          description: state.basicDraft.description
            ? state.basicDraft.description
            : null,
          categoryId: Number(state.basicDraft.category_id || 0),
          brandId: Number(state.basicDraft.brand_id || 0),
          isActive: state.basicDraft.is_active,
          showMrp: state.showMrp,
          discountEnabled: state.discountEnabled,
          attributes: [],
        };

        const variants = state.variantRows.map((v) => ({
          id: v.id || null,
          price: v.price !== "" && v.price != null ? Number(v.price) : null,
          tradePrice:
            v.trade_price !== "" && v.trade_price != null
              ? Number(v.trade_price)
              : null,
          stockQuantity: Number(v.stock_quantity || 0),
          isActive: v.is_active !== false,
          attributes: buildVariantAttributePayloads(v.attrs, attrTypes),
        }));

        const images = state.imageRows
          .filter((i) => i.image_url?.trim())
          .map((i, idx) => ({
            imageUrl: i.image_url.trim(),
            altText: i.alt_text || null,
            isPrimary: !!i.is_primary,
            displayOrder: i.display_order ?? idx + 1,
          }));

        const ingredientsList = state.ingredientRows
          .filter((i) => i.ingredient_id)
          .map((i) => ({
            ingredientId: Number(i.ingredient_id),
            concentration: i.concentration || null,
            displayOrder: i.display_order || null,
          }));

        payload.images = images;
        payload.ingredients = ingredientsList;
        payload.variants = variants;

        try {
          let saved;
          if (isEdit) {
            saved = await api.products.update(product.id, payload);
            const idx = products.findIndex((p) => p.id === product.id);
            if (idx !== -1) {
              products[idx] = {
                ...products[idx],
                ...payload,
                name: nameVal,
                slug: slugVal,
              };
            }
          } else {
            saved = await api.products.create(payload);
            if (!saved?.id)
              throw new Error("Product created but id not returned.");
            products.push({
              ...payload,
              id: saved.id,
              name: nameVal,
              slug: slugVal,
            });
          }

          showToast(`Product ${isEdit ? "updated" : "created"}!`, "success");
        } catch (err) {
          showToast(err?.message || "Product save failed.", "error");
          return;
        }

        closeProductModal();
        draw();
      };
    }
  }

  /* ═══════════════════ ATTRIBUTE TYPES ═══════════════════════ */
  function renderAttrTypes(el) {
    const DATA_TYPES = [
      "text",
      "number",
      "boolean",
      "date",
      "select",
      "multiselect",
    ];

    function draw() {
      el.innerHTML = `
<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">Attribute Types (${attrTypesList.length})</span>
    <button class="btn btn-primary btn-sm" id="addAttrTypeBtn">${ICON.plus} Add Attribute Type</button>
  </div>
  <div class="notice-box notice-info" style="margin:0 0 14px;">
    Use <strong>select</strong> or <strong>multiselect</strong> when the attribute has a fixed list of options (<em>Manage Values</em>). Use <strong>text</strong>, <strong>number</strong>, <strong>boolean</strong>, or <strong>date</strong> for a single value per variant — no option list.
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead>
        <tr>
          <th>Name</th><th>Display Name</th><th>Data Type</th><th>Length</th><th>Behavior</th>
          <th style="text-align:center;">Predefined Values</th><th class="right">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${
          attrTypesList.length
            ? attrTypesList
                .map((t) => {
                  const apiDt = t.data_type || t.dataType || "";
                  const showManage = attrTypeUsesPredefinedOptions(apiDt);
                  return `
          <tr>
            <td style="font-weight:600;">${esc(t.name)}</td>
            <td>${esc(t.display_name || t.displayName || t.name)}</td>
            <td><span class="badge badge-neutral">${esc(displayDataTypeLabel(apiDt))}</span></td>
            <td style="font-size:12px;color:#6b7280;">
              ${
                (t.min_length ?? t.minLength ?? t.max_length ?? t.maxLength)
                  ? `${esc(String(t.min_length ?? t.minLength ?? 0))} - ${esc(String(t.max_length ?? t.maxLength ?? "∞"))}`
                  : "—"
              }
            </td>
            <td>
              <span class="badge ${(t.is_filterable ?? t.isFilterable) ? "badge-blue" : "badge-neutral"}">Filterable</span>
              <span class="badge ${(t.is_searchable ?? t.isSearchable) ? "badge-green" : "badge-neutral"}" style="margin-left:4px;">Searchable</span>
            </td>
            <td style="text-align:center;">
              ${
                showManage
                  ? `<button type="button" class="btn btn-neutral btn-sm manage-values-btn" data-id="${t.id}" data-name="${esc(t.name)}" data-dt="${esc(apiDt)}">Manage Values</button>`
                  : `<span style="font-size:12px;color:#9ca3af;">—</span>`
              }
            </td>
            <td class="right" style="white-space:nowrap;">
              <button class="btn btn-default btn-sm edit-attr-btn" data-id="${t.id}" style="margin-right:4px;">${ICON.edit}</button>
              <button class="btn btn-sm" style="border:1px solid #fca5a5;color:#ef4444;" data-id="${t.id}" data-name="${esc(t.name)}" data-del="attrType">${ICON.trash}</button>
            </td>
          </tr>`;
                })
                .join("")
            : `<tr><td colspan="7" style="text-align:center;padding:32px;color:#9ca3af;">No attribute types yet. Click <strong>+ Add Attribute Type</strong> to get started.</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>`;

      el.querySelector("#addAttrTypeBtn").addEventListener("click", () =>
        openAttrTypeForm(null),
      );

      el.querySelectorAll(".edit-attr-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = attrTypesList.find((x) => String(x.id) === btn.dataset.id);
          if (t) openAttrTypeForm(t);
        });
      });

      el.querySelectorAll('[data-del="attrType"]').forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm(`Delete attribute type "${btn.dataset.name}"?`)) return;
          try {
            await api.attributeTypes.delete(btn.dataset.id);
            attrTypesList = attrTypesList.filter(
              (t) => String(t.id) !== btn.dataset.id,
            );
            showToast("Attribute type deleted.", "success");
          } catch (err) {
            showToast(err?.message || "Delete failed.", "error");
            return;
          }
          draw();
        });
      });

      el.querySelectorAll(".manage-values-btn").forEach((btn) => {
        btn.addEventListener("click", () =>
          openValuesDrawer(btn.dataset.id, btn.dataset.name, btn.dataset.dt),
        );
      });
    }

    function openAttrTypeForm(attrType) {
      const isEdit = !!attrType;
      openDrawer(
        isEdit ? `Edit: ${attrType.name}` : "Add Attribute Type",
        `<form id="attrTypeForm">
          <div class="attrtype-form">
          <div class="attrtype-section">
            <p class="attrtype-section-title">Basic Information</p>
            <div class="form-group">
            <label>Name *</label>
            <input name="name" value="${esc(attrType?.name || "")}" required placeholder="e.g. Volume, Color, Skin Type">
          </div>
          <div class="form-group">
            <label>Display Name *</label>
            <input name="display_name" value="${esc(attrType?.display_name || attrType?.displayName || attrType?.name || "")}" required placeholder="e.g. Skin Type, Product Size">
            <p class="field-help">User-friendly label shown in filters/search chips and product UI.</p>
          </div>
          <div class="form-group">
            <label>Category (Optional)</label>
            <select name="category_id">
              <option value="">Global (all categories)</option>
              ${categories.map((c) => `<option value="${c.id}" ${Number(c.id) === Number(attrType?.category_id ?? attrType?.categoryId) ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
            </select>
            <p class="field-help">Set only when this attribute type should be limited to a specific category.</p>
          </div>
          <div class="form-group">
            <label>Data Type</label>
            <select name="data_type" id="attrDataTypeSelect">
              ${DATA_TYPES.map((dt) => `<option value="${dt}" ${apiDataTypeToFormSelectValue(attrType?.data_type || attrType?.dataType) === dt ? "selected" : ""}>${dt}</option>`).join("")}
            </select>
            <p class="field-help">Use <em>select</em> for predefined options; use <em>text</em>/<em>number</em> for free-form values.</p>
          </div>
          <div class="form-grid" id="attrLengthRangeRow">
            <div class="form-group">
              <label>Min Length</label>
              <input name="min_length" type="number" min="0" step="1" value="${esc(attrType?.min_length ?? attrType?.minLength ?? "")}" placeholder="e.g. 2">
            </div>
            <div class="form-group">
              <label>Max Length</label>
              <input name="max_length" type="number" min="1" step="1" value="${esc(attrType?.max_length ?? attrType?.maxLength ?? "")}" placeholder="e.g. 100">
            </div>
          </div>
          <p class="field-help" id="attrLengthHelp">Applies to text-based attribute inputs and option labels only.</p>
          </div>
          <div class="attrtype-section">
            <p class="attrtype-section-title">Behavior</p>
            <div class="form-grid">
            <div class="form-group toggle-option">
              <label class="toggle" style="margin-top:6px;">
                <input type="checkbox" name="is_filterable" ${(attrType?.is_filterable ?? attrType?.isFilterable) !== false ? "checked" : ""}>
                <span class="toggle-slider"></span>
              </label>
              <p class="field-help"><strong>Filterable:</strong> appears as a selectable facet/filter option on listing pages.</p>
            </div>
            <div class="form-group toggle-option">
              <label class="toggle" style="margin-top:6px;">
                <input type="checkbox" name="is_searchable" ${(attrType?.is_searchable ?? attrType?.isSearchable) !== false ? "checked" : ""}>
                <span class="toggle-slider"></span>
              </label>
              <p class="field-help"><strong>Searchable:</strong> contributes to keyword search matching/indexing.</p>
            </div>
          </div>
          </div>
          </div>
        </form>`,
        `<button class="btn btn-neutral btn-sm" id="drawerCancelBtn">Cancel</button>
         <button class="btn btn-primary" id="saveAttrTypeBtn">💾 Save</button>`,
      );

      outlet
        .querySelector("#drawerCancelBtn")
        .addEventListener("click", closeDrawer);
      const dataTypeSelect = outlet.querySelector("#attrDataTypeSelect");
      const lengthRow = outlet.querySelector("#attrLengthRangeRow");
      const lengthHelp = outlet.querySelector("#attrLengthHelp");
      const refreshLengthVisibility = () => {
        const dt = String(dataTypeSelect?.value || "").toLowerCase();
        const show = dt === "text" || dt === "select" || dt === "multiselect";
        if (lengthRow) lengthRow.style.display = show ? "grid" : "none";
        if (lengthHelp) lengthHelp.style.display = show ? "block" : "none";
      };
      dataTypeSelect?.addEventListener("change", refreshLengthVisibility);
      refreshLengthVisibility();
      outlet
        .querySelector("#saveAttrTypeBtn")
        .addEventListener("click", async () => {
          const form = outlet.querySelector("#attrTypeForm");
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }
          const fd = new FormData(form);
          const minLengthRaw = String(fd.get("min_length") || "").trim();
          const maxLengthRaw = String(fd.get("max_length") || "").trim();
          const data = {
            name: fd.get("name").trim(),
            displayName: fd.get("display_name").trim(),
            dataType: fd.get("data_type"),
            minLength: minLengthRaw === "" ? null : Number(minLengthRaw),
            maxLength: maxLengthRaw === "" ? null : Number(maxLengthRaw),
            categoryId: fd.get("category_id")
              ? Number(fd.get("category_id"))
              : null,
            isFilterable: fd.get("is_filterable") === "on",
            isSearchable: fd.get("is_searchable") === "on",
          };
          try {
            if (isEdit) {
              await api.attributeTypes.update(attrType.id, data);
              const idx = attrTypesList.findIndex((t) => t.id === attrType.id);
              if (idx !== -1)
                attrTypesList[idx] = { ...attrTypesList[idx], ...data };
            } else {
              const res = await api.attributeTypes.create(data);
              if (!res?.id)
                throw new Error("Attribute type created but id not returned.");
              attrTypesList.push({ ...data, id: res.id });
            }
            showToast(
              `Attribute type ${isEdit ? "updated" : "created"}!`,
              "success",
            );
          } catch (err) {
            showToast(err?.message || "Attribute type save failed.", "error");
            return;
          }
          closeDrawer();
          draw();
        });
    }

    async function openValuesDrawer(typeId, typeName, dataType) {
      let values = [];
      try {
        values = normalizeList(await api.attributeTypes.valuesByType(typeId));
      } catch {
        values = [];
      }

      function renderValuesBody() {
        outlet.querySelector("#drawerBody").innerHTML = `
<p style="font-size:12.5px;color:#9ca3af;margin:0 0 12px;">
  ${
    String(dataType || "").toLowerCase() === "multiselect"
      ? "These are the predefined options (customers may choose multiple where the storefront supports it)."
      : "These are the predefined options users pick from for this attribute."
  }
</p>
<div id="attrValsList">
  ${values
    .map(
      (v, i) => `
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;" data-vi="${i}">
      <input class="menu-link-input" style="flex:1;" value="${esc(v.label || v.display_name || v.value || "")}" placeholder="Value label" data-vi="${i}" data-field="label">
      <input class="menu-link-input compact-number-input" value="${esc(i + 1)}" title="Auto order" type="number" data-vi="${i}" data-field="sort_order" readonly>
      <button class="row-del-btn" data-vi="${i}" data-act="val:del">${ICON.trash}</button>
    </div>
  `,
    )
    .join("")}
</div>
<button class="btn btn-neutral btn-sm" id="addValBtn" style="margin-top:8px;">${ICON.plus} Add Value</button>`;

        outlet.querySelector("#addValBtn").addEventListener("click", () => {
          values.push({ label: "" });
          renderValuesBody();
        });
        outlet.querySelectorAll('[data-field="label"]').forEach((inp) => {
          inp.addEventListener("input", (e) => {
            values[Number(inp.dataset.vi)].label = e.target.value;
          });
        });
        outlet.querySelectorAll('[data-act="val:del"]').forEach((btn) => {
          btn.addEventListener("click", () => {
            values.splice(Number(btn.dataset.vi), 1);
            renderValuesBody();
          });
        });
      }

      openDrawer(
        `Values: ${typeName}`,
        "",
        `<button class="btn btn-neutral btn-sm" id="drawerCancelBtn">Cancel</button>
         <button class="btn btn-primary" id="saveValuesBtn">💾 Save Values</button>`,
      );
      renderValuesBody();

      outlet
        .querySelector("#drawerCancelBtn")
        .addEventListener("click", closeDrawer);
      outlet
        .querySelector("#saveValuesBtn")
        .addEventListener("click", async () => {
          const cleanVals = values
            .filter((v) => (v.label || "").trim())
            .map((v, i) => ({
              value: v.label.trim(),
              displayName: v.label.trim(),
              displayOrder: i + 1,
            }));
          try {
            await api.attributeTypes.saveValues(typeId, cleanVals);
            showToast("Values saved!", "success");
          } catch (err) {
            showToast(err?.message || "Values save failed.", "error");
            return;
          }
          closeDrawer();
        });
    }

    draw();
  }

  /* ═══════════════════ CATEGORIES & BRANDS ════════════════════ */
  function renderCatalog(el) {
    function drawCats() {
      return `
<div class="admin-card" style="margin-bottom:16px;">
  <div class="admin-card-head">
    <span class="admin-card-title">Categories (${categories.length})</span>
    <button class="btn btn-primary btn-sm" id="addCatBtn">${ICON.plus} Add Category</button>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead><tr><th>Name</th><th>Slug</th><th>Parent</th><th>Active</th><th class="right">Actions</th></tr></thead>
      <tbody>
        ${
          categories.length
            ? categories
                .map((c) => {
                  const parent = categories.find((x) => x.id === c.parentId);
                  return `<tr>
            <td style="font-weight:600;">${esc(c.name)}</td>
            <td style="font-family:monospace;font-size:12px;">${esc(c.slug || "")}</td>
            <td>${esc(parent?.name || "—")}</td>
            <td><span class="badge ${c.isActive !== false ? "badge-green" : "badge-neutral"}">${c.isActive !== false ? "Yes" : "No"}</span></td>
            <td class="right" style="white-space:nowrap;">
              <button class="btn btn-default btn-sm edit-cat-btn" data-id="${c.id}" style="margin-right:4px;">${ICON.edit}</button>
              <button class="btn btn-sm del-cat-btn" style="border:1px solid #fca5a5;color:#ef4444;" data-id="${c.id}" data-name="${esc(c.name)}">${ICON.trash}</button>
            </td>
          </tr>`;
                })
                .join("")
            : `<tr><td colspan="5" style="text-align:center;padding:24px;color:#9ca3af;">No categories yet</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>`;
    }

    function drawBrands() {
      return `
<div class="admin-card">
  <div class="admin-card-head">
    <span class="admin-card-title">Brands (${brands.length})</span>
    <button class="btn btn-primary btn-sm" id="addBrandBtn">${ICON.plus} Add Brand</button>
  </div>
  <div class="admin-table-wrap">
    <table class="admin-table">
      <thead><tr><th>Name</th><th>Slug</th><th>Description</th><th class="right">Actions</th></tr></thead>
      <tbody>
        ${
          brands.length
            ? brands
                .map(
                  (b) => `<tr>
          <td style="font-weight:600;">${esc(b.name)}</td>
          <td style="font-family:monospace;font-size:12px;">${esc(b.slug || "")}</td>
          <td style="max-width:200px;font-size:12px;color:#6b7280;">${esc(b.description || "—")}</td>
          <td class="right" style="white-space:nowrap;">
            <button class="btn btn-default btn-sm edit-brand-btn" data-id="${b.id}" style="margin-right:4px;">${ICON.edit}</button>
            <button class="btn btn-sm del-brand-btn" style="border:1px solid #fca5a5;color:#ef4444;" data-id="${b.id}" data-name="${esc(b.name)}">${ICON.trash}</button>
          </td>
        </tr>`,
                )
                .join("")
            : `<tr><td colspan="4" style="text-align:center;padding:24px;color:#9ca3af;">No brands yet</td></tr>`
        }
      </tbody>
    </table>
  </div>
</div>`;
    }

    function draw() {
      el.innerHTML = drawCats() + drawBrands();

      /* Category CRUD */
      el.querySelector("#addCatBtn").addEventListener("click", () =>
        openCatDrawer(null),
      );
      el.querySelectorAll(".edit-cat-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const c = categories.find((x) => String(x.id) === btn.dataset.id);
          if (c) openCatDrawer(c);
        });
      });
      el.querySelectorAll(".del-cat-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm(`Delete category "${btn.dataset.name}"?`)) return;
          try {
            await api.categories.delete(btn.dataset.id);
            categories = categories.filter(
              (c) => String(c.id) !== btn.dataset.id,
            );
            showToast("Category deleted.", "success");
            draw();
          } catch {
            showToast("Delete failed.", "error");
          }
        });
      });

      /* Brand CRUD */
      el.querySelector("#addBrandBtn").addEventListener("click", () =>
        openBrandDrawer(null),
      );
      el.querySelectorAll(".edit-brand-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const b = brands.find((x) => String(x.id) === btn.dataset.id);
          if (b) openBrandDrawer(b);
        });
      });
      el.querySelectorAll(".del-brand-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!confirm(`Delete brand "${btn.dataset.name}"?`)) return;
          try {
            await api.brands.delete(btn.dataset.id);
            brands = brands.filter((b) => String(b.id) !== btn.dataset.id);
            showToast("Brand deleted.", "success");
            draw();
          } catch {
            showToast("Delete failed.", "error");
          }
        });
      });
    }
    draw();

    function openCatDrawer(cat) {
      const isEdit = !!cat;
      const body = `
<form id="catForm">
  <div class="form-grid">
    <div class="form-group form-full">
      <label>Category Name *</label>
      <input name="name" value="${esc(cat?.name || "")}" required placeholder="e.g. Haircare">
    </div>
    <div class="form-group form-full">
      <label>Slug</label>
      <input name="slug" value="${esc(cat?.slug || "")}" placeholder="auto-generated if empty">
    </div>
    <div class="form-group form-full">
      <label>Parent Category</label>
      <select name="parentId">
        <option value="">None (top-level)</option>
        ${categories
          .filter((c) => c.id !== cat?.id)
          .map(
            (c) =>
              `<option value="${c.id}" ${c.id === cat?.parentId ? "selected" : ""}>${esc(c.name)}</option>`,
          )
          .join("")}
      </select>
    </div>
    <div class="form-group form-full">
      <label>Description</label>
      <textarea name="description">${esc(cat?.description || "")}</textarea>
    </div>
    <div class="form-group form-full">
      <label>Brands for this Category</label>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;border:1px solid #e5e7eb;border-radius:8px;padding:10px;background:#fff;">
        ${
          brands.length
            ? brands
                .map((b) => {
                  const selected = (cat?.brandIds || []).some(
                    (id) => Number(id) === Number(b.id),
                  );
                  return `<label style="display:flex;align-items:center;gap:6px;font-size:13px;">
              <input type="checkbox" name="brandIds" value="${b.id}" ${selected ? "checked" : ""}>
              <span>${esc(b.name)}</span>
            </label>`;
                })
                .join("")
            : '<span style="font-size:12px;color:#9ca3af;">No brands found. Create brand first.</span>'
        }
      </div>
    </div>
    <div class="form-group form-full">
      <label>Category Image</label>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <input type="file" id="catImageFile" accept="${fileAccept}" style="flex:1;min-width:220px;">
      </div>
      <input name="imageUrl" id="catImagePath" value="${esc(cat?.imageUrl || "")}" placeholder="Uploaded relative path" readonly style="margin-top:6px;background:#f8fafc;">
      <div style="margin-top:8px;">
        <app-thumbnail id="catImageThumb" src="${esc(toPreviewUrl(cat?.imageUrl || ""))}" alt="Category image preview" size="120" fit="cover" is-close-button="true"></app-thumbnail>
      </div>
    </div>
    <div class="form-group">
      <label>Display Order</label>
      <input type="number" name="displayOrder" value="${esc(cat?.displayOrder ?? "")}">
    </div>
    <div class="form-group">
      <label>Is Active</label>
      <div class="toggle-wrap" style="margin-top:6px;">
        <label class="toggle">
          <input type="checkbox" name="isActive" ${cat?.isActive !== false ? "checked" : ""}>
          <span class="toggle-slider"></span>
        </label>
      </div>
    </div>
  </div>
</form>`;
      openDrawer(
        isEdit ? `Edit Category: ${cat.name}` : "Add Category",
        body,
        `<button class="btn btn-neutral" id="drawerCancelBtn">Cancel</button>
         <button class="btn btn-primary" id="drawerSaveBtn">💾 Save</button>`,
      );
      outlet
        .querySelector("#drawerCancelBtn")
        .addEventListener("click", closeDrawer);
      outlet.querySelector("#catImageFile")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        const thumb = outlet.querySelector("#catImageThumb");
        if (!thumb) return;
        if (file) thumb.setInput(file);
        else
          thumb.setInput(
            toPreviewUrl(outlet.querySelector("#catImagePath")?.value || ""),
          );
      });
      outlet
        .querySelector("#catImageThumb")
        ?.addEventListener("thumbnail:close", async () => {
          const pathInput = outlet.querySelector("#catImagePath");
          const fileInput = outlet.querySelector("#catImageFile");
          const thumb = outlet.querySelector("#catImageThumb");
          const oldPath = pathInput?.value?.trim() || "";
          if (isManagedUploadPath(oldPath)) {
            try {
              await api.uploads.deleteImage(oldPath);
            } catch (err) {
              showToast(
                err?.message || "Could not delete image file.",
                "error",
              );
              return;
            }
          }
          if (pathInput) pathInput.value = "";
          if (fileInput) fileInput.value = "";
          thumb?.setInput("");
        });
      outlet
        .querySelector("#drawerSaveBtn")
        .addEventListener("click", async () => {
          const form = outlet.querySelector("#catForm");
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }
          const saveBtn = outlet.querySelector("#drawerSaveBtn");
          const fileInput = outlet.querySelector("#catImageFile");
          const pathInput = outlet.querySelector("#catImagePath");
          const fd = new FormData(form);
          const currentImageUrl = cat?.imageUrl || null;
          let nextImageUrl = String(
            fd.get("imageUrl") || currentImageUrl || "",
          ).trim();
          const selectedFile = fileInput?.files?.[0];
          const payload = {
            name: fd.get("name"),
            slug: fd.get("slug") || null,
            parentId: fd.get("parentId") ? Number(fd.get("parentId")) : null,
            description: fd.get("description") || null,
            imageUrl: null,
            displayOrder: fd.get("displayOrder")
              ? Number(fd.get("displayOrder"))
              : null,
            isActive: fd.get("isActive") === "on",
            brandIds: fd
              .getAll("brandIds")
              .map((x) => Number(x))
              .filter(Boolean),
          };
          try {
            // Single-flow UX: if user selected a file and clicks Save, upload it automatically.
            if (selectedFile) {
              nextImageUrl = await uploadImageFromInput(
                fileInput,
                "categories",
              );
              if (pathInput) pathInput.value = nextImageUrl;
            }
            payload.imageUrl = nextImageUrl || null;
            saveBtn.disabled = true;
            if (isEdit) {
              await api.categories.update(cat.id, payload);
              Object.assign(
                categories.find((c) => c.id === cat.id),
                payload,
              );
            } else {
              const saved = await api.categories.create(payload);
              categories.push({ ...payload, id: saved?.id });
            }
            showToast(`Category ${isEdit ? "updated" : "created"}!`, "success");
          } catch (err) {
            showToast(err?.message || "Category save failed.", "error");
            return;
          } finally {
            saveBtn.disabled = false;
          }
          closeDrawer();
          draw();
        });
    }

    function openBrandDrawer(brand) {
      const isEdit = !!brand;
      const body = `
<form id="brandForm">
  <div class="form-grid">
    <div class="form-group form-full">
      <label>Brand Name *</label>
      <input name="name" value="${esc(brand?.name || "")}" required placeholder="e.g. Pharmaceris">
    </div>
    <div class="form-group form-full">
      <label>Slug</label>
      <input name="slug" value="${esc(brand?.slug || "")}" placeholder="auto-generated if empty">
    </div>
    <div class="form-group form-full">
      <label>Description</label>
      <textarea name="description">${esc(brand?.description || "")}</textarea>
    </div>
    <div class="form-group form-full">
      <label>Brand Logo</label>
      <input type="file" name="logo_file" id="brandLogoFile" accept="${fileAccept}" style="width:100%;">
      <input name="logoUrl" id="brandLogoPath" value="${esc(brand?.logoUrl || "")}" placeholder="Current relative path (optional if no new file)" readonly style="margin-top:6px;background:#f8fafc;">
      <div style="margin-top:8px;">
        <app-thumbnail id="brandLogoThumb" src="${esc(toPreviewUrl(brand?.logoUrl || ""))}" alt="Brand logo preview" size="120" fit="contain" is-close-button="true"></app-thumbnail>
      </div>
    </div>
  </div>
</form>`;
      openDrawer(
        isEdit ? `Edit Brand: ${brand.name}` : "Add Brand",
        body,
        `<button class="btn btn-neutral" id="drawerCancelBtn">Cancel</button>
         <button class="btn btn-primary" id="drawerSaveBtn">💾 Save</button>`,
      );
      outlet
        .querySelector("#drawerCancelBtn")
        .addEventListener("click", closeDrawer);
      outlet
        .querySelector("#brandLogoFile")
        ?.addEventListener("change", (e) => {
          const file = e.target.files?.[0];
          const thumb = outlet.querySelector("#brandLogoThumb");
          if (!thumb) return;
          if (file) {
            thumb.setInput(file);
          } else {
            const current = outlet.querySelector("#brandLogoPath")?.value || "";
            thumb.setInput(toPreviewUrl(current));
          }
        });
      outlet
        .querySelector("#brandLogoThumb")
        ?.addEventListener("thumbnail:close", async () => {
          const pathInput = outlet.querySelector("#brandLogoPath");
          const fileInput = outlet.querySelector("#brandLogoFile");
          const thumb = outlet.querySelector("#brandLogoThumb");
          const oldPath = pathInput?.value?.trim() || "";
          if (isManagedUploadPath(oldPath)) {
            try {
              await api.uploads.deleteImage(oldPath);
            } catch (err) {
              showToast(
                err?.message || "Could not delete image file.",
                "error",
              );
              return;
            }
          }
          if (pathInput) pathInput.value = "";
          if (fileInput) fileInput.value = "";
          thumb?.setInput("");
        });
      outlet
        .querySelector("#drawerSaveBtn")
        .addEventListener("click", async () => {
          const form = outlet.querySelector("#brandForm");
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }
          const saveBtn = outlet.querySelector("#drawerSaveBtn");
          const name = form.querySelector('[name="name"]').value.trim();
          const slug = form.querySelector('[name="slug"]').value.trim();
          const description = form
            .querySelector('[name="description"]')
            .value.trim();
          const currentLogoUrl = brand?.logoUrl || "";
          const logoPath =
            form.querySelector('[name="logoUrl"]').value.trim() ||
            currentLogoUrl;
          const fd = new FormData();
          fd.append("name", name);
          fd.append("slug", slug);
          fd.append("description", description);
          fd.append("logoUrl", logoPath);
          const logoFile = form.querySelector("#brandLogoFile")?.files?.[0];
          if (logoFile) fd.append("logoFile", logoFile);
          const idempotencyKey = buildBrandIdempotencyKey({
            isEdit,
            brandId: brand?.id,
            name,
            slug,
            description,
            logoPath,
            file: logoFile,
          });
          if (activeRequestKeys.has(idempotencyKey)) return;
          activeRequestKeys.add(idempotencyKey);
          saveBtn.disabled = true;
          setDrawerLoading(true);
          try {
            if (isEdit) {
              const updated = await api.brands.update(brand.id, fd, {
                idempotencyKey,
              });
              Object.assign(
                brands.find((b) => b.id === brand.id),
                updated || {},
              );
            } else {
              const saved = await api.brands.create(fd, { idempotencyKey });
              brands.push(saved);
            }
            showToast(`Brand ${isEdit ? "updated" : "created"}!`, "success");
          } catch (err) {
            showToast(err?.message || "Brand save failed.", "error");
            return;
          } finally {
            activeRequestKeys.delete(idempotencyKey);
            saveBtn.disabled = false;
            setDrawerLoading(false);
          }
          closeDrawer();
          draw();
        });
    }
  }

  /* ═══════════════════ MENU MANAGER ═══════════════════════════ */
  function renderMenu(el) {
    /**
     * Menu config is brand-driven: each nav item = one brand from the DB.
     * cfg[] = { brand_id, label, tagline, icon, show_in_nav, nav_order,
     *           featured: { label, href },
     *           groups: [{ title, links: [{ category_id, label, href }] }] }
     *
     * On save → full cfg is kept in-memory, PUT /api/admin/navigation,
     * and the storefront mega-menu cache is refreshed.
     */

    // Build working config: merge saved config with DB brands
    function buildCfg() {
      const saved = JSON.parse(JSON.stringify(loadMenuConfig() || []));
      const catImageById = new Map(
        (categories || []).map((c) => [
          Number(c.id),
          c?.thumbnailUrl || c?.imageUrl || c?.image_url || "",
        ]),
      );
      brands.forEach((brand) => {
        const brandSlug =
          brand.slug || brand.name.toLowerCase().replace(/\s+/g, "-");
        const brandThumb = brand.logoUrl || brand.logo_url || "";
        if (!saved.find((c) => c.brand_id === brand.id)) {
          saved.push({
            brand_id: brand.id,
            brand_slug: brandSlug,
            label: brand.name,
            tagline: brand.description || "",
            icon: brand.icon || "🏷️",
            thumbnailUrl: brandThumb,
            show_in_nav: false,
            nav_order: 999,
            featured: {
              label: `Shop all ${brand.name}`,
              href: `/brands/${brandSlug}`,
            },
            groups: [],
          });
        } else {
          const entry = saved.find((c) => c.brand_id === brand.id);
          if (!entry.label) entry.label = brand.name;
          if (!entry.brand_slug) entry.brand_slug = brandSlug;
          if (!entry.thumbnailUrl) entry.thumbnailUrl = brandThumb;
          (entry.groups || []).forEach((g) => {
            (g.links || []).forEach((l) => {
              if (!l.thumbnailUrl && Number.isFinite(Number(l.category_id))) {
                l.thumbnailUrl = catImageById.get(Number(l.category_id)) || "";
              }
            });
          });
        }
      });
      return saved.sort((a, b) => (a.nav_order ?? 999) - (b.nav_order ?? 999));
    }

    let cfg = buildCfg();
    // Re-number nav_order for items in menu
    cfg
      .filter((c) => c.show_in_nav)
      .forEach((c, i) => {
        c.nav_order = i + 1;
      });

    function draw() {
      const inMenu = cfg
        .filter((c) => c.show_in_nav)
        .sort((a, b) => a.nav_order - b.nav_order);
      const notMenu = cfg.filter((c) => !c.show_in_nav);

      el.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
  <div>
    <h6 style="font-size:14px;font-weight:700;color:#1a2a4a;margin:0 0 2px;">Navigation Menu Manager</h6>
    <p style="font-size:12px;color:#9ca3af;margin:0;">Manage which brands and categories appear in the storefront mega-menu.</p>
  </div>
  <div style="display:flex;gap:8px;">
    <button class="btn btn-primary btn-sm" id="saveMenuBtn">💾 Save & Apply</button>
    <button class="btn btn-neutral btn-sm" id="resetMenuBtn">↺ Reset</button>
  </div>
</div>

${
  brands.length === 0
    ? `
  <div class="notice-box notice-warning" style="margin-bottom:14px;">
    No brands found in the database. Add brands in <strong>Categories &amp; Brands</strong> first — then configure the menu here.
  </div>
`
    : ""
}

<div class="mm-layout">

  <!-- LEFT: Active menu items -->
  <div class="mm-panel">
    <div class="mm-panel-head">
      ${ICON.menu} In Navigation
      <span style="font-size:11px;font-weight:400;color:#9ca3af;">${inMenu.length} brand${inMenu.length !== 1 ? "s" : ""}</span>
    </div>
    <div class="mm-panel-body" id="mmActivePanel">
      ${inMenu.length === 0 ? `<div class="mm-empty">No brands in menu yet.<br>Add brands from the right panel.</div>` : ""}
      ${inMenu
        .map(
          (entry, pos) => `
        <div class="mm-brand-card is-active" data-bid="${entry.brand_id}">
          <div class="mm-brand-card-head">
            <div class="mm-brand-order">
              <button data-act="mm:up" data-bid="${entry.brand_id}" title="Move up">▲</button>
              <button data-act="mm:down" data-bid="${entry.brand_id}" title="Move down">▼</button>
            </div>
            <span class="mm-brand-thumb">
              ${
                entry.thumbnailUrl
                  ? `<img src="${esc(toPreviewUrl(entry.thumbnailUrl))}" alt="${esc(entry.label || "Brand")}">`
                  : `<span class="mm-brand-thumb-fallback">${esc((entry.label || entry.icon || "B").slice(0, 2).toUpperCase())}</span>`
              }
            </span>
            <div class="mm-brand-info">
              <div class="mm-brand-name">${esc(entry.label)}</div>
              <div class="mm-brand-tagline">${esc(entry.tagline) || "—"}</div>
            </div>
            <div class="mm-brand-actions">
              <button class="btn btn-sm btn-neutral" data-act="mm:expand" data-bid="${entry.brand_id}" title="Edit">
                ${ICON.edit}
              </button>
              <label class="mm-toggle" title="Toggle visibility">
                <input type="checkbox" data-act="mm:toggle" data-bid="${entry.brand_id}" checked>
                <span class="mm-toggle-slider"></span>
              </label>
            </div>
          </div>
          <div class="mm-brand-body" id="mmBody_${entry.brand_id}">
            <div class="mm-field-label">Display Label</div>
            <div class="mm-field-row">
              <input value="${esc(entry.icon || "🏷️")}" style="max-width:44px;text-align:center;" data-field="icon" data-bid="${entry.brand_id}" placeholder="🧴">
              <input value="${esc(entry.label)}" data-field="label" data-bid="${entry.brand_id}" placeholder="Brand display name">
            </div>
            <div class="mm-field-label">Brand Thumbnail (Square)</div>
            <div class="mm-thumb-upload-row">
              <input type="file" id="mmThumbFile_${entry.brand_id}" accept="${fileAccept}">
            </div>
            <input class="mm-thumb-path" value="${esc(entry.thumbnailUrl || "")}" data-field="thumbnailUrl" data-bid="${entry.brand_id}" placeholder="Uploaded relative path e.g. /uploads/menu/brand-x.webp">
            <div style="margin:8px 0 6px;">
              <app-thumbnail data-act="mm:brandThumb" data-bid="${entry.brand_id}" src="${esc(entry.tempThumbnailUrl || toPreviewUrl(entry.thumbnailUrl || ""))}" alt="Brand thumbnail preview" size="72" fit="cover" is-close-button="true"></app-thumbnail>
            </div>
            <div class="mm-field-label">Tagline</div>
            <div class="mm-field-row">
              <input value="${esc(entry.tagline || "")}" data-field="tagline" data-bid="${entry.brand_id}" placeholder="Short description for mega-menu">
            </div>
            <div class="mm-field-label">Featured "Shop All" Link</div>
            <div class="mm-field-row">
              <input value="${esc(entry.featured?.label || "")}" data-field="feat_label" data-bid="${entry.brand_id}" placeholder='e.g. "Shop all Pharmaceris"'>
              <input value="${esc(entry.featured?.href || "")}" data-field="feat_href" data-bid="${entry.brand_id}" placeholder="/products?brand=pharmaceris" style="flex:2;">
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;margin:12px 0 6px;">
              <span class="mm-field-label" style="margin:0;">Category Groups</span>
              <button class="btn btn-sm btn-neutral" data-act="mm:addGroup" data-bid="${entry.brand_id}">${ICON.plus} Add Group</button>
            </div>
            ${(entry.groups || [])
              .map(
                (g, gi) => `
              <div class="mm-group">
                <div class="mm-group-head">
                  <input value="${esc(g.title)}" data-field="group_title" data-bid="${entry.brand_id}" data-gi="${gi}" placeholder="Group title (e.g. Haircare)">
                  <button class="row-del-btn" data-act="mm:delGroup" data-bid="${entry.brand_id}" data-gi="${gi}" title="Remove group">${ICON.trash}</button>
                </div>
                <div class="mm-group-body">
                  <span style="font-size:11px;color:#9ca3af;width:100%;display:block;margin-bottom:4px;">Click categories to add/remove:</span>
                  ${
                    categories.length === 0
                      ? `<span style="font-size:11.5px;color:#9ca3af;font-style:italic;">No categories found in database.</span>`
                      : categories
                          .map((cat) => {
                            const inGroup = (g.links || []).some(
                              (l) => l.category_id === cat.id,
                            );
                            const categorySlug = getCategorySlug(cat);
                            return `<span class="mm-cat-chip${inGroup ? " selected" : ""}"
                          data-act="mm:toggleCat" data-bid="${entry.brand_id}" data-gi="${gi}" data-catid="${cat.id}"
                          data-catname="${esc(cat.name)}" data-catslug="${esc(categorySlug)}"
                          title="${esc(cat.name)}">
                          ${inGroup ? "✓" : "+"} ${esc(cat.name)}
                        </span>`;
                          })
                          .join("")
                  }
                  ${
                    (g.links || []).length > 0
                      ? `
                    <div class="mm-link-override-list">
                      ${(g.links || [])
                        .map(
                          (link, li) => `
                        <div class="mm-link-override-item">
                          <div class="mm-link-override-head">
                            <span class="mm-link-override-title">${esc(link.label || "Category link")}</span>
                            <div class="mm-link-override-actions">
                              ${(() => {
                                const catObj = categories.find(
                                  (c) =>
                                    Number(c.id) === Number(link.category_id),
                                );
                                const categoryThumb =
                                  catObj?.thumbnailUrl ||
                                  catObj?.imageUrl ||
                                  catObj?.image_url ||
                                  "";
                                const effectiveThumb = String(
                                  link.thumbnailUrl || "",
                                ).trim();
                                const isOverridden =
                                  effectiveThumb &&
                                  (!categoryThumb ||
                                    effectiveThumb !==
                                      String(categoryThumb).trim());
                                return `<span class="mm-link-mode-badge ${isOverridden ? "is-overridden" : "is-default"}">${isOverridden ? "Overridden" : "Default"}</span>`;
                              })()}
                              <button class="btn btn-sm btn-neutral" type="button" data-act="mm:clearLinkThumb" data-bid="${entry.brand_id}" data-gi="${gi}" data-li="${li}" title="Use category image">Use Category Image</button>
                            </div>
                          </div>
                          <div class="mm-link-override-row">
                            <input type="file" id="mmLinkThumbFile_${entry.brand_id}_${gi}_${li}" accept="${fileAccept}">
                          </div>
                          <input class="mm-link-override-path" value="${esc(link.thumbnailUrl || "")}" data-field="link_thumb" data-bid="${entry.brand_id}" data-gi="${gi}" data-li="${li}" placeholder="Optional override path. Leave empty to use category image.">
                          <div style="margin-top:6px;">
                            <app-thumbnail data-act="mm:linkThumb" data-bid="${entry.brand_id}" data-gi="${gi}" data-li="${li}" src="${esc(toPreviewUrl(link.thumbnailUrl || ""))}" alt="Link thumbnail preview" size="60" fit="cover" is-close-button="true"></app-thumbnail>
                          </div>
                        </div>
                      `,
                        )
                        .join("")}
                    </div>
                  `
                      : ""
                  }
                </div>
              </div>
            `,
              )
              .join("")}
            ${(entry.groups || []).length === 0 ? `<p style="font-size:12px;color:#9ca3af;margin:6px 0 0;">Add a group, then pick categories to include as links.</p>` : ""}
          </div>
        </div>
      `,
        )
        .join("")}
    </div>
  </div>

  <!-- RIGHT: Available brands not in menu -->
  <div class="mm-panel">
    <div class="mm-panel-head">
      Add Brand to Menu
      <span style="font-size:11px;font-weight:400;color:#9ca3af;">${notMenu.length} available</span>
    </div>
    <div class="mm-panel-body">
      ${
        notMenu.length === 0
          ? `<div class="mm-empty">All brands are already in the menu.</div>`
          : notMenu
              .map(
                (entry) => `
          <div class="mm-available-item">
            <span class="mm-available-thumb">
              ${
                entry.thumbnailUrl
                  ? `<img src="${esc(toPreviewUrl(entry.thumbnailUrl))}" alt="${esc(entry.label || "Brand")}">`
                  : `<span class="mm-brand-thumb-fallback">${esc((entry.label || entry.icon || "B").slice(0, 2).toUpperCase())}</span>`
              }
            </span>
            <div>
              <div class="mm-available-name">${esc(entry.label)}</div>
              ${entry.tagline ? `<div style="font-size:11px;color:#9ca3af;">${esc(entry.tagline)}</div>` : ""}
            </div>
            <button class="btn btn-sm btn-primary" data-act="mm:add" data-bid="${entry.brand_id}" style="margin-left:auto;">
              ${ICON.plus} Add
            </button>
          </div>
        `,
              )
              .join("")
      }
      ${notMenu.length > 0 ? `<p style="font-size:11.5px;color:#9ca3af;margin:4px 0 0;text-align:center;">After adding, expand the brand card on the left to assign categories.</p>` : ""}
    </div>
  </div>

</div>`;

      /* ── Bind events ── */

      // Expand / collapse brand body
      el.querySelectorAll('[data-act="mm:expand"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const body = el.querySelector(`#mmBody_${btn.dataset.bid}`);
          body?.classList.toggle("open");
        });
      });

      // Move up / down
      el.querySelectorAll('[data-act="mm:up"],[data-act="mm:down"]').forEach(
        (btn) => {
          btn.addEventListener("click", () => {
            const bid = Number(btn.dataset.bid);
            const active = cfg
              .filter((c) => c.show_in_nav)
              .sort((a, b) => a.nav_order - b.nav_order);
            const idx = active.findIndex((c) => c.brand_id === bid);
            const isUp = btn.dataset.act === "mm:up";
            const swapIdx = isUp ? idx - 1 : idx + 1;
            if (swapIdx < 0 || swapIdx >= active.length) return;
            const tmp = active[idx].nav_order;
            active[idx].nav_order = active[swapIdx].nav_order;
            active[swapIdx].nav_order = tmp;
            draw();
          });
        },
      );

      // Toggle visibility
      el.querySelectorAll('[data-act="mm:toggle"]').forEach((chk) => {
        chk.addEventListener("change", () => {
          const entry = cfg.find((c) => c.brand_id === Number(chk.dataset.bid));
          if (entry) {
            entry.show_in_nav = chk.checked;
            if (!chk.checked) entry.nav_order = 999;
            else {
              const maxOrder = Math.max(
                0,
                ...cfg
                  .filter((c) => c.show_in_nav)
                  .map((c) => c.nav_order || 0),
              );
              entry.nav_order = maxOrder + 1;
            }
          }
          draw();
        });
      });

      // Add brand to menu from available panel
      el.querySelectorAll('[data-act="mm:add"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const entry = cfg.find((c) => c.brand_id === Number(btn.dataset.bid));
          if (entry) {
            entry.show_in_nav = true;
            const maxOrder = Math.max(
              0,
              ...cfg.filter((c) => c.show_in_nav).map((c) => c.nav_order || 0),
            );
            entry.nav_order = maxOrder + 1;
          }
          draw();
        });
      });

      // Add group to brand
      el.querySelectorAll('[data-act="mm:addGroup"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const entry = cfg.find((c) => c.brand_id === Number(btn.dataset.bid));
          if (entry) entry.groups.push({ title: "New Group", links: [] });
          draw();
          // Auto-expand the body
          setTimeout(
            () =>
              el
                .querySelector(`#mmBody_${btn.dataset.bid}`)
                ?.classList.add("open"),
            0,
          );
        });
      });

      // Delete group
      el.querySelectorAll('[data-act="mm:delGroup"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const entry = cfg.find((c) => c.brand_id === Number(btn.dataset.bid));
          if (entry) entry.groups.splice(Number(btn.dataset.gi), 1);
          draw();
        });
      });

      // Toggle category in group
      el.querySelectorAll('[data-act="mm:toggleCat"]').forEach((chip) => {
        chip.addEventListener("click", () => {
          const entry = cfg.find(
            (c) => c.brand_id === Number(chip.dataset.bid),
          );
          if (!entry) return;
          const gi = Number(chip.dataset.gi);
          const bid = Number(chip.dataset.bid);
          const group = entry.groups[gi];
          if (!group) return;
          const catId = Number(chip.dataset.catid);
          const existing = group.links.findIndex(
            (l) => l.category_id === catId,
          );
          if (existing > -1) {
            group.links.splice(existing, 1);
          } else {
            const catName = chip.dataset.catname || "";
            const catSlug =
              slugifySegment(chip.dataset.catslug) || String(catId);
            const catObj = categories.find((c) => Number(c.id) === catId);
            const catThumb =
              catObj?.thumbnailUrl ||
              catObj?.imageUrl ||
              catObj?.image_url ||
              "";
            // Clean category URL: /:categorySlug
            group.links.push({
              category_id: catId,
              label: catName,
              href: `/${catSlug}`,
              thumbnailUrl: catThumb,
            });
          }
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Select per-link thumbnail override file (uploaded on Save)
      el.querySelectorAll('[id^="mmLinkThumbFile_"]').forEach((fileInput) => {
        fileInput.addEventListener("change", (e) => {
          const [bid, gi, li] = String(fileInput.id)
            .replace("mmLinkThumbFile_", "")
            .split("_")
            .map(Number);
          const entry = cfg.find((c) => c.brand_id === bid);
          const link = entry?.groups?.[gi]?.links?.[li];
          const file = e.target.files?.[0] || null;
          if (!link) return;
          link._pendingFile = file;
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Clear per-link override (fallback to category image behavior)
      el.querySelectorAll('[data-act="mm:clearLinkThumb"]').forEach((btn) => {
        btn.addEventListener("click", async () => {
          const bid = Number(btn.dataset.bid);
          const gi = Number(btn.dataset.gi);
          const li = Number(btn.dataset.li);
          const entry = cfg.find((c) => c.brand_id === bid);
          const link = entry?.groups?.[gi]?.links?.[li];
          if (!link) return;
          const catObj = categories.find(
            (c) => Number(c.id) === Number(link.category_id),
          );
          const categoryThumb =
            catObj?.thumbnailUrl || catObj?.imageUrl || catObj?.image_url || "";
          const shouldDeleteFile =
            isManagedUploadPath(link.thumbnailUrl) &&
            String(link.thumbnailUrl || "").trim() !==
              String(categoryThumb || "").trim();
          if (shouldDeleteFile) {
            try {
              await api.uploads.deleteImage(link.thumbnailUrl);
            } catch (err) {
              showToast(
                err?.message || "Could not delete override file.",
                "error",
              );
              return;
            }
          }
          link.thumbnailUrl = "";
          link._pendingFile = null;
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Select brand thumbnail file (uploaded on Save)
      el.querySelectorAll('[id^="mmThumbFile_"]').forEach((fileInput) => {
        fileInput.addEventListener("change", (e) => {
          const bid = Number(String(fileInput.id).replace("mmThumbFile_", ""));
          const entry = cfg.find((c) => c.brand_id === bid);
          const file = e.target.files?.[0] || null;
          if (!entry) return;
          entry._pendingFile = file;
          entry.tempThumbnailUrl = file ? URL.createObjectURL(file) : "";
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Remove brand thumbnail via X button (persisted on Save & Apply)
      el.querySelectorAll('[data-act="mm:brandThumb"]').forEach((t) => {
        t.addEventListener("thumbnail:close", async () => {
          const bid = Number(t.dataset.bid);
          const entry = cfg.find((c) => c.brand_id === bid);
          if (!entry) return;
          if (isManagedUploadPath(entry.thumbnailUrl)) {
            try {
              await api.uploads.deleteImage(entry.thumbnailUrl);
            } catch (err) {
              showToast(
                err?.message || "Could not delete thumbnail file.",
                "error",
              );
              return;
            }
          }
          entry.thumbnailUrl = "";
          entry.tempThumbnailUrl = "";
          entry._pendingFile = null;
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Remove link thumbnail override via X button (falls back to category image)
      el.querySelectorAll('[data-act="mm:linkThumb"]').forEach((t) => {
        t.addEventListener("thumbnail:close", async () => {
          const bid = Number(t.dataset.bid);
          const gi = Number(t.dataset.gi);
          const li = Number(t.dataset.li);
          const entry = cfg.find((c) => c.brand_id === bid);
          const link = entry?.groups?.[gi]?.links?.[li];
          if (!link) return;
          const catObj = categories.find(
            (c) => Number(c.id) === Number(link.category_id),
          );
          const categoryThumb =
            catObj?.thumbnailUrl || catObj?.imageUrl || catObj?.image_url || "";
          const shouldDeleteFile =
            isManagedUploadPath(link.thumbnailUrl) &&
            String(link.thumbnailUrl || "").trim() !==
              String(categoryThumb || "").trim();
          if (shouldDeleteFile) {
            try {
              await api.uploads.deleteImage(link.thumbnailUrl);
            } catch (err) {
              showToast(
                err?.message || "Could not delete override file.",
                "error",
              );
              return;
            }
          }
          link.thumbnailUrl = "";
          link._pendingFile = null;
          draw();
          setTimeout(
            () => el.querySelector(`#mmBody_${bid}`)?.classList.add("open"),
            0,
          );
        });
      });

      // Live edit fields (label, tagline, icon, thumbnailUrl, feat_label, feat_href, group_title)
      el.querySelectorAll("[data-field]").forEach((input) => {
        input.addEventListener("input", () => {
          const entry = cfg.find(
            (c) => c.brand_id === Number(input.dataset.bid),
          );
          if (!entry) return;
          const gi =
            input.dataset.gi !== undefined
              ? Number(input.dataset.gi)
              : undefined;
          const f = input.dataset.field;
          if (f === "label") entry.label = input.value;
          if (f === "tagline") entry.tagline = input.value;
          if (f === "icon") entry.icon = input.value;
          if (f === "thumbnailUrl") entry.thumbnailUrl = input.value;
          if (f === "feat_label")
            (entry.featured = entry.featured || {}).label = input.value;
          if (f === "feat_href")
            (entry.featured = entry.featured || {}).href = input.value;
          if (f === "group_title" && gi !== undefined)
            entry.groups[gi].title = input.value;
          if (f === "link_thumb" && gi !== undefined) {
            const li = Number(input.dataset.li);
            if (!Number.isNaN(li) && entry.groups?.[gi]?.links?.[li]) {
              entry.groups[gi].links[li].thumbnailUrl = input.value;
            }
          }
        });
      });

      // Save & Apply — persist in memory + PostgreSQL
      el.querySelector("#saveMenuBtn").addEventListener("click", async () => {
        try {
          // Upload selected menu files as part of save flow.
          for (const entry of cfg) {
            if (entry?._pendingFile) {
              const result = await api.uploads.uploadImage(entry._pendingFile, {
                folder: "menu",
              });
              entry.thumbnailUrl =
                result?.relativePath || entry.thumbnailUrl || "";
              entry._pendingFile = null;
              entry.tempThumbnailUrl = "";
            }
            for (const group of entry.groups || []) {
              for (const link of group.links || []) {
                if (link?._pendingFile) {
                  const result = await api.uploads.uploadImage(
                    link._pendingFile,
                    { folder: "menu" },
                  );
                  link.thumbnailUrl =
                    result?.relativePath || link.thumbnailUrl || "";
                  link._pendingFile = null;
                }
              }
            }
          }
        } catch (err) {
          showToast(err?.message || "Thumbnail upload failed.", "error");
          return;
        }
        const catImageById = new Map(
          (categories || []).map((c) => [
            Number(c.id),
            c?.thumbnailUrl || c?.imageUrl || c?.image_url || "",
          ]),
        );
        const catSlugById = new Map(
          (categories || []).map((c) => [Number(c.id), getCategorySlug(c)]),
        );
        cfg.forEach((entry) => {
          (entry.groups || []).forEach((g) => {
            (g.links || []).forEach((l) => {
              if (Number.isFinite(Number(l.category_id))) {
                const fixedSlug = catSlugById.get(Number(l.category_id));
                if (fixedSlug) l.href = `/${fixedSlug}`;
              } else if (typeof l.href === "string" && l.href.startsWith("/")) {
                const cleaned = slugifySegment(l.href.replace(/^\//, ""));
                if (cleaned) l.href = `/${cleaned}`;
              }
              if (!l.thumbnailUrl && Number.isFinite(Number(l.category_id))) {
                l.thumbnailUrl = catImageById.get(Number(l.category_id)) || "";
              }
            });
          });
        });
        menuConfig = cfg;
        saveMenuConfig(cfg);
        try {
          await api.admin.saveNavigation(cfg);
          refreshMegaCategoriesFromStorage();
          window.dispatchEvent(new CustomEvent("mega-menu:updated"));
          showToast("Menu saved and synced.", "success");
        } catch (err) {
          showToast(
            `Menu save failed: ${err.message || "server unavailable"}`,
            "error",
          );
        }
      });

      // Reset — local defaults + clear server copy so other clients fall back unless they have cache
      el.querySelector("#resetMenuBtn").addEventListener("click", async () => {
        if (!confirm("Reset menu to default static config?")) return;
        saveMenuConfig(null);
        try {
          await api.admin.saveNavigation([]);
        } catch {
          /* offline */
        }
        cfg = buildCfg();
        menuConfig = cfg;
        refreshMegaCategoriesFromStorage();
        window.dispatchEvent(new CustomEvent("mega-menu:updated"));
        draw();
        showToast("Menu reset to defaults.", "info");
      });
    }

    draw();
  }

  /* ─── start on dashboard ─── */
  renderTab("dashboard");
}

/* ══════════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════════ */
function normalizeList(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.items)) return res.items;
  if (Array.isArray(res.results)) return res.results;
  return [];
}

function showToast(msg, type = "info") {
  const colors = { success: "#166534", error: "#991b1b", info: "#1e40af" };
  const bg = { success: "#dcfce7", error: "#fee2e2", info: "#dbeafe" };
  const t = document.createElement("div");
  t.style.cssText = `position:fixed;bottom:20px;right:20px;z-index:9999;padding:12px 18px;border-radius:8px;font-size:13px;font-weight:600;background:${bg[type]};color:${colors[type]};box-shadow:0 4px 16px rgba(0,0,0,.1);max-width:320px;`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function getDefaultMenuConfig() {
  return [
    {
      id: "pharmaceris",
      label: "Pharmaceris",
      tagline: "Dermatology & clinical care",
      icon: "🧴",
      groups: [
        {
          title: "Haircare",
          links: [
            {
              label: "Hair & scalp (Line H)",
              href: "/products?category=pharmaceris-h-hair-and-scalp-care",
            },
          ],
        },
        {
          title: "Skincare",
          links: [
            {
              label: "Acne & oily (Line T)",
              href: "/products?category=pharmaceris-t-acne-prone-skin",
            },
            {
              label: "Discolouration (Line W)",
              href: "/products?category=pharmaceris-w-skin-with-discolouration",
            },
          ],
        },
      ],
      featured: {
        label: "Shop all Pharmaceris",
        href: "/products?brand=pharmaceris",
      },
    },
    {
      id: "rivaj",
      label: "Rivaj",
      tagline: "Cosmetics & beauty",
      icon: "💄",
      groups: [
        {
          title: "Face",
          links: [
            {
              label: "Foundation & base",
              href: "/products?brand=rivaj&search=foundation",
            },
          ],
        },
        {
          title: "Eyes & lips",
          links: [
            { label: "Lip colour", href: "/products?brand=rivaj&search=lip" },
          ],
        },
      ],
      featured: { label: "Rivaj bestsellers", href: "/products?brand=rivaj" },
    },
    {
      id: "stationery",
      label: "Stationery",
      tagline: "Office & school supplies",
      icon: "✏️",
      groups: [
        {
          title: "Writing",
          links: [
            {
              label: "Pens & refills",
              href: "/products?category=stationery&search=pen",
            },
          ],
        },
        {
          title: "Desk",
          links: [
            { label: "Organisers", href: "/products?category=stationery" },
          ],
        },
      ],
      featured: {
        label: "New stationery",
        href: "/products?category=stationery&sort=newest",
      },
    },
  ];
}
