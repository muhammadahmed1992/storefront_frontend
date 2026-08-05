import {
  buildProductBreadcrumb,
  renderBreadcrumbsHtml,
} from '../../storefront_shared/breadcrumbs/product-breadcrumb.js';

export {
  buildProductBreadcrumb,
  buildCategoryBreadcrumb,
  resolveCategoryHierarchyFromProduct,
  renderBreadcrumbsHtml,
} from '../../storefront_shared/breadcrumbs/product-breadcrumb.js';

/** Apply canonical taxonomy breadcrumbs to a PDP outlet. */
export function applyProductBreadcrumbs(outlet, product) {
  const breadcrumbList = outlet?.querySelector('#breadcrumbList');
  if (!breadcrumbList) return;
  breadcrumbList.innerHTML = renderBreadcrumbsHtml(buildProductBreadcrumb(product));
}
