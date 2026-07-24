/**
 * StoreFront UI primitives — shared rendering helpers (Phase 13.2).
 * Composition over inheritance; no framework, no Lit.
 */
export { escHtml } from './html.js';
export { renderButton } from './button.js';
export {
  renderLoadingText,
  renderGridLoading,
  renderInlineLoading,
  renderCenteredLoading,
  renderGridError,
  renderGridEmpty,
  renderInlineError,
  renderCenteredError,
  bindRetryButton,
} from './state.js';
export {
  renderBreadcrumbsHtml,
  buildListingBreadcrumbs,
  buildCampaignsIndexBreadcrumbs,
  buildCampaignDetailBreadcrumbs,
  renderBreadcrumbBar,
} from './breadcrumb.js';
export {
  renderPageTitle,
  renderSectionHeading,
  renderContentSection,
  renderGrid,
  renderPanel,
} from './layout.js';
export { FOOTER_LINK_GROUPS, FOOTER_COPYRIGHT, renderFooter, mountFooter } from './footer.js';
export { mountTaxonomyIndex, getTaxonomyIndexConfig } from './taxonomy-index.js';
export { renderProductCard, renderListingProductFigure } from './product/product-card.js';
export {
  DEFAULT_PRODUCT_IMAGE,
  renderProductImage,
  renderDiscountBadge,
  renderCampaignBadge,
  renderCampaignMembershipHint,
  renderPrice,
  renderHomePrice,
  renderStockBadge,
  renderProductMetaBrand,
  renderProductTitleLink,
  renderAddToCartButton,
  renderFilterChip,
} from './product/product-primitives.js';
