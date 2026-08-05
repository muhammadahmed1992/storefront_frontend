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
  buildProductBreadcrumb,
  applyProductBreadcrumbs,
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
export {
  FOOTER_LINK_GROUPS,
  FOOTER_SOCIAL_LINKS,
  FOOTER_PAYMENT_BADGES,
  FOOTER_COPYRIGHT,
  FOOTER_TAGLINE,
  renderFooter,
  mountFooter,
} from './footer.js';
export {
  DEFAULT_ANNOUNCEMENTS,
  ANNOUNCEMENT_STORAGE_KEY,
  resolveAnnouncements,
  renderAnnouncementBar,
  mountAnnouncementBar,
} from './announcement-bar.js';
export {
  renderHeader,
  mountHeader,
  refreshHeader,
  updateCartBadge,
  attachHeaderListeners,
  buildMegaDropdown,
  buildMobileNavShell,
} from './header.js';
export {
  HOME_DEFAULT_CONTENT,
  resolveHomeContent,
  resolveHeroImageUrl,
} from './home/home-config.js';
export {
  renderHomePageShell,
  renderHomeHero,
  renderHomeSectionHeader,
  renderHomeCampaignCard,
  renderHomeCategoryCard,
  renderHomePromoBlock,
  renderHomeNewsletter,
  renderHomeProductGrid,
  renderHomeEmpty,
} from './home/home-sections.js';
export {
  setMegaMenuEditorialConfig,
  resolveMegaEditorial,
  splitMegaGroups,
  renderMegaLinkList,
} from './mega-menu-config.js';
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
