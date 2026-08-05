import { api, cartStore } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { mapListProduct } from '../utils/storefront-catalog.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import { sortStorefrontCampaigns } from '../utils/campaign-storefront.js';
import { consumeHomeBootstrap } from '../utils/storefront-bootstrap.js';
import { resolveHomeContent } from '../ui/home/home-config.js';
import {
  renderHomePageShell,
  renderHomeHero,
  renderHomeSectionHeader,
  renderHomeCampaignCard,
  renderHomeCategoryCard,
  renderHomeProductGrid,
  renderHomeEmpty,
} from '../ui/home/home-sections.js';

function initHomeScrollReveal(outlet) {
  const sections = outlet.querySelectorAll('.home-page > section, .home-page .home-section');
  if (!sections.length) return;

  const reveal = (el) => el.classList.add('is-visible');

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sections.forEach(reveal);
    return;
  }

  if (!('IntersectionObserver' in window)) {
    sections.forEach(reveal);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });

  sections.forEach((section) => {
    if (section.id === 'homeHero') {
      reveal(section);
      return;
    }
    observer.observe(section);
  });

  setTimeout(() => {
    sections.forEach((section) => {
      if (!section.classList.contains('is-visible')) reveal(section);
    });
  }, 900);
}

function safeHydrateSection(label, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`[home-view] ${label} failed:`, err);
  }
}

function wireHomeInteractions(outlet, allProducts, content) {
  outlet.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn || btn.disabled) return;
    const { id, name, price, img } = btn.dataset;
    const product = allProducts.find((p) => String(p.id) === String(id));
    cartStore.add(
      {
        id: parseInt(id, 10) || 0,
        name,
        price: parseFloat(price) || 0,
        primaryImageUrl: img,
        stockQuantity: product?.variant?.stockQuantity ?? 99,
      },
      1,
      product?.variant || null,
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${name.slice(0, 30)} added to cart!`, type: 'success' },
    }));
  });

  const form = outlet.querySelector('#homeNewsletterForm');
  const status = outlet.querySelector('#homeNewsletterStatus');
  const submitBtn = outlet.querySelector('#homeNewsletterSubmit');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = outlet.querySelector('#homeNewsletterEmail');
    const email = emailInput?.value?.trim();
    if (!email) {
      status.textContent = content.newsletter.errorMessage;
      status.classList.add('is-error');
      return;
    }
    submitBtn?.setAttribute('aria-busy', 'true');
    submitBtn?.classList.add('loading');
    status.textContent = '';
    status.classList.remove('is-error', 'is-success');
    await new Promise((r) => setTimeout(r, 400));
    submitBtn?.removeAttribute('aria-busy');
    submitBtn?.classList.remove('loading');
    status.textContent = content.newsletter.successMessage;
    status.classList.add('is-success');
    form.reset();
  });
}

function populateCampaigns(outlet, campaigns, content) {
  const section = outlet.querySelector('#campaignsSection');
  const grid = outlet.querySelector('#campaignsGrid');
  if (!grid) return;

  if (!campaigns.length) {
    section?.remove();
    return;
  }

  const header = section?.querySelector('.home-section-head');
  if (header && campaigns.length >= 2) {
    header.outerHTML = renderHomeSectionHeader({
      title: content.sections.campaigns.title,
      subtitle: content.sections.campaigns.subtitle,
      href: Routes.campaigns(),
      linkLabel: content.sections.campaigns.viewAllLabel,
    });
  }

  grid.innerHTML = campaigns.map((c) => `<div class="home-grid-item">${renderHomeCampaignCard(c)}</div>`).join('');
}

function populateCategories(outlet, categories) {
  const grid = outlet.querySelector('#categoryGrid');
  if (!grid) return;
  grid.innerHTML = categories.length
    ? categories.map((c) => `<div class="home-grid-item">${renderHomeCategoryCard(c)}</div>`).join('')
    : renderHomeEmpty('No categories available yet.');
}

function populateProductSection(outlet, selector, products) {
  const grid = outlet.querySelector(selector);
  if (!grid) return;
  grid.innerHTML = renderHomeProductGrid(products, { variant: 'home' });
}

function hydrateHomeSections(outlet, { products, categories, campaigns, content }) {
  safeHydrateSection('hero', () => {
    const hero = outlet.querySelector('#homeHero');
    if (hero) {
      hero.outerHTML = renderHomeHero(content);
    }
  });

  safeHydrateSection('campaigns', () => populateCampaigns(outlet, campaigns, content));
  safeHydrateSection('featured products', () => populateProductSection(outlet, '#featuredProductsGrid', products.slice(0, 5)));
  safeHydrateSection('categories', () => populateCategories(outlet, categories));
  safeHydrateSection('new arrivals', () => populateProductSection(outlet, '#newArrivalsGrid', products.slice(5, 9)));
  safeHydrateSection('recommended', () => populateProductSection(outlet, '#recommendedGrid', products.slice(0, 10)));
}

export async function mountHome(outlet) {
  const bootstrap = consumeHomeBootstrap();
  const content = resolveHomeContent(bootstrap);
  const isSsrHome = bootstrap?.preRendered && outlet.getAttribute('data-storefront-ssr') === 'home';

  updatePageSeo({
    title: 'StoreFront',
    description: staticPageMetaDescription('Premium skincare and beauty, curated for you'),
  });

  if (!isSsrHome) {
    outlet.innerHTML = renderHomePageShell(content);
  }

  let allProducts = [];
  let categories = [];
  let campaigns = [];

  if (isSsrHome) {
    allProducts = (bootstrap.featuredProducts || []).map(mapListProduct);
    categories = bootstrap.featuredCategories || [];
    campaigns = hasFeature(FEATURES.CAMPAIGNS) ? (bootstrap.featuredCampaigns || []) : [];
    hydrateHomeSections(outlet, { products: allProducts, categories, campaigns, content });
    initHomeScrollReveal(outlet);
    wireHomeInteractions(outlet, allProducts, content);
    return;
  }

  try {
    const requests = [
      api.products.list({ pageSize: 20, sortBy: 'created_at', sortDir: 'desc', purchasable: true }),
      api.categories.list({ pageSize: 8, sortBy: 'display_order', sortDir: 'asc' }),
    ];
    if (hasFeature(FEATURES.CAMPAIGNS)) {
      requests.push(api.storefront.listCampaigns({ pageSize: 6 }).catch(() => ({ data: [] })));
    }
    const results = await Promise.all(requests);
    allProducts = (results[0].data || []).map(mapListProduct);
    categories = results[1].data || [];
    if (hasFeature(FEATURES.CAMPAIGNS) && results[2]) {
      campaigns = sortStorefrontCampaigns(results[2].data || []);
    } else {
      outlet.querySelector('#campaignsSection')?.remove();
    }
  } catch (err) {
    console.error('[home-view] load failed:', err);
    outlet.querySelector('#campaignsGrid') && (outlet.querySelector('#campaignsGrid').innerHTML = renderHomeEmpty('Unable to load offers right now.'));
    outlet.querySelector('#featuredProductsGrid') && (outlet.querySelector('#featuredProductsGrid').innerHTML = renderHomeEmpty('Unable to load products right now.'));
  }

  hydrateHomeSections(outlet, { products: allProducts, categories, campaigns, content });
  initHomeScrollReveal(outlet);
  wireHomeInteractions(outlet, allProducts, content);
}
