import { renderBreadcrumbsHtml } from '../utils/routing/listing-compose.js';
import { Routes } from '../utils/routing/navigation.js';
import { buildProductBreadcrumb } from '../../storefront_shared/breadcrumbs/product-breadcrumb.js';

export { renderBreadcrumbsHtml, buildListingBreadcrumbs } from '../utils/routing/listing-compose.js';
export {
  buildProductBreadcrumb,
  buildCategoryBreadcrumb,
  resolveCategoryHierarchyFromProduct,
} from '../../storefront_shared/breadcrumbs/product-breadcrumb.js';

/** Apply canonical taxonomy breadcrumbs to a PDP outlet. */
export function applyProductBreadcrumbs(outlet, product) {
  const breadcrumbList = outlet?.querySelector('#breadcrumbList');
  if (!breadcrumbList) return;
  breadcrumbList.innerHTML = renderBreadcrumbsHtml(buildProductBreadcrumb(product));
}

/** Breadcrumb trail for /campaigns index. */
export function buildCampaignsIndexBreadcrumbs() {
  return [
    { label: 'Home', href: Routes.home() },
    { label: 'Campaigns', href: null },
  ];
}

/** Breadcrumb trail for /campaigns/:slug (title may be placeholder while loading). */
export function buildCampaignDetailBreadcrumbs(title, { titleId = '' } = {}) {
  return [
    { label: 'Home', href: Routes.home() },
    { label: 'Campaigns', href: Routes.campaigns() },
    { label: title || 'Loading…', href: null, id: titleId || undefined },
  ];
}

/**
 * Full breadcrumb bar section (listing pages use py-3, campaign pages use py-4).
 */
export function renderBreadcrumbBar(items, { pyClass = 'py-3', listId = '' } = {}) {
  const listAttr = listId ? ` id="${listId}"` : '';
  return `
<section class="bg-neutral-100" style="padding: var(--space-6) 0;">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0"${listAttr}>
      ${renderBreadcrumbsHtml(items)}
    </ul>
  </div>
</section>`;
}
