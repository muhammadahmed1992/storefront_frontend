import './components/toast-notification.js';
import { initSpaRouter, registerView, parseRoute, renderCurrent } from './components/spa-router.js';
import { cartStore } from './components/api.js';
import './components/thumbnail.js';
import { mountHome }         from './views/home-view.js';
import { mountProducts }     from './views/products-view.js';
import { mountProduct }      from './views/product-detail-view.js';
import { mountCategories }   from './views/categories-view.js';
import { mountBrands }       from './views/brands-view.js';
import { mountCart }         from './views/cart-view.js';
import { mountCheckout }     from './views/checkout-view.js';
import { mountConfirmation } from './views/confirmation-view.js';
import { mountAdmin }        from './views/admin-view.js';
import { mountLogin }        from './views/login-view.js';
import { mountSignup }       from './views/signup-view.js';
import { mountVerifyEmail }  from './views/verify-email-view.js';
import { mountSaved }        from './views/saved-view.js';
import { mountCampaigns }    from './views/campaigns-view.js';
import { mountCampaignDetail } from './views/campaign-detail-view.js';
import { hydrateMegaMenuFromApi } from './components/nav-catalog.js';
import AuthService from './services/auth.service.js';
import { useWishlistStore } from './stores/wishlistStore.js';
import { bindWishlistButtons, refreshWishlistButtons } from './ui/wishlist/wishlist-button.js';
import { loadTenantFeatures, refreshTenantFeatures } from './utils/tenant-features.js';
import { loadTenantCurrency, getTenantCurrency } from './utils/tenant-currency.js';
import { peekStorefrontBootstrap, applyStorefrontBootstrapTenantContext } from './utils/storefront-bootstrap.js';
import { isHydratedSsrProductOutlet } from './utils/storefront-product-hydration.js';
import { setAdminMenuConfig, refreshMegaCategoriesFromStorage } from './components/nav-catalog.js';
import {
  showStorefrontToast,
  redirectCampaignUnavailable,
  featureFlagsChanged,
  wasFeatureDisabled,
  wasPricingFeatureDisabled,
  FEATURE_RERENDER_VIEWS,
} from './utils/feature-ux.js';
import { FEATURES, getEnabledFeatures, hasFeature } from './utils/features.js';
import { mountHeader, refreshHeader, updateCartBadge, updateWishlistBadge } from './ui/header.js';
import { mountAnnouncementBar } from './ui/announcement-bar.js';
import { mountFooter } from './ui/footer.js';
import { setMegaMenuEditorialConfig } from './ui/mega-menu-config.js';

/* ── Register all routes ─────────────────────────────────────────── */
registerView('home',         mountHome);
registerView('products',     mountProducts);
registerView('product',      mountProduct);
registerView('categories',   mountCategories);
registerView('brands',       mountBrands);
registerView('cart',         mountCart);
registerView('checkout',     mountCheckout);
registerView('confirmation', mountConfirmation);
registerView('admin',        mountAdmin);
registerView('login',        mountLogin);
registerView('signup',       mountSignup);
registerView('verify-email', mountVerifyEmail);
registerView('saved',        mountSaved);
registerView('campaigns',    mountCampaigns);
registerView('campaign',     mountCampaignDetail);

async function restoreAuthSession() {
  const token = localStorage.getItem('pharma_token');
  if (!token) return;
  try {
    await AuthService.me();
    await useWishlistStore.getState().syncIds();
  } catch {
    AuthService.clearAuthSession();
    useWishlistStore.getState().reset();
  }
}

/* ── Bootstrap: sync mega-menu from API, then paint shell + router ── */
(async function bootstrap() {
  await restoreAuthSession();

  const storefrontBootstrap = peekStorefrontBootstrap();
  if (storefrontBootstrap) {
    applyStorefrontBootstrapTenantContext(storefrontBootstrap);
    const navItems = storefrontBootstrap.navigation?.items;
    if (Array.isArray(navItems) && navItems.length) {
      setAdminMenuConfig(navItems);
      refreshMegaCategoriesFromStorage();
    }
    const editorial = storefrontBootstrap.homeContent?.megaMenu?.editorial
      || storefrontBootstrap.homeContent?.megaMenu
      || storefrontBootstrap.branding?.megaMenuEditorial
      || storefrontBootstrap.branding?.megaMenu;
    if (editorial) setMegaMenuEditorialConfig(editorial);
  }

  await Promise.all([
    storefrontBootstrap ? Promise.resolve(getEnabledFeatures()) : loadTenantFeatures(),
    storefrontBootstrap?.tenantSettings?.currencyCode
      ? Promise.resolve(getTenantCurrency())
      : loadTenantCurrency(),
    storefrontBootstrap?.navigation?.items?.length
      ? Promise.resolve()
      : hydrateMegaMenuFromApi(),
  ]);
  mountAnnouncementBar(document.getElementById('spa-announcement-slot'), storefrontBootstrap);
  mountHeader();
  mountFooter();
  window.addEventListener('mega-menu:updated', () => {
    refreshHeader();
    updateCartBadge();
  });

  window.addEventListener('cart:updated', updateCartBadge);
  window.addEventListener('auth:changed', (e) => {
    refreshHeader();
    loadTenantFeatures();
    if (e.detail?.user) {
      void useWishlistStore.getState().syncIds();
    } else {
      useWishlistStore.getState().reset();
    }
  });

  window.addEventListener('wishlist:updated', () => {
    updateWishlistBadge();
    refreshWishlistButtons(document.getElementById('spa-outlet') || document);
  });

  window.addEventListener('features:changed', async (e) => {
    refreshHeader();

    const previous = e.detail?.previous ?? [];
    const current = e.detail?.current ?? getEnabledFeatures();
    const { view } = parseRoute();

    if (!featureFlagsChanged(previous, current)) {
      return;
    }

    if ((view === 'campaigns' || view === 'campaign') && !hasFeature(FEATURES.CAMPAIGNS)) {
      redirectCampaignUnavailable();
      return;
    }

    if (view !== 'checkout' && cartStore.items.length && wasPricingFeatureDisabled(previous, current)) {
      try {
        await cartStore.refreshPricingPreview();
        if (wasFeatureDisabled(previous, current, FEATURES.PROMOTIONS)) {
          showStorefrontToast('Promotions are no longer available.');
        } else {
          showStorefrontToast('Your cart has been updated.');
        }
      } catch (err) {
        console.warn('[features:changed] cart preview refresh failed:', err);
      }
    }

    if (view !== 'checkout' && FEATURE_RERENDER_VIEWS.includes(view)) {
      renderCurrent();
      return;
    }

    if (view === 'product') {
      const outlet = document.getElementById('spa-outlet');
      if (isHydratedSsrProductOutlet(outlet)) {
        return;
      }
    }
  });

  window.addEventListener('focus', () => {
    void refreshTenantFeatures({ force: false });
  });

  document.addEventListener('spa:rendered', () => {
    refreshHeader();
    refreshWishlistButtons(document.getElementById('spa-outlet') || document);
    
    // Hide footer on admin screens
    const { view } = parseRoute();
    const footer = document.getElementById('spa-footer');
    if (footer) {
      if (view === 'admin') {
        footer.style.display = 'none';
      } else {
        footer.style.display = '';
      }
    }
  });

  bindWishlistButtons(document);
  initSpaRouter();
})();
