import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  campaignDiscountLabel,
  formatCampaignPeriod,
  campaignEndsInDays,
  sortStorefrontCampaigns,
  productEffectiveDiscountBadgeHtml,
  campaignMembershipHintHtml,
} from '../utils/campaign-storefront.js';
import {
  mapListProduct,
  previewUrl,
  pricingHtml,
  mapVariantPricing,
  paginationControls,
  bindPaginationControls,
} from '../utils/storefront-catalog.js';
import { consumeCampaignBootstrap } from '../utils/storefront-bootstrap.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function matchesCampaignBootstrapContext(bootstrap) {
  const listing = bootstrap?.listingContext;
  if (!listing) return false;
  const params = new URLSearchParams(window.location.search);
  const page = Number(params.get('page') || 1);
  return listing.page === page && listing.pageSize === 24 && page === 1;
}

function wireCampaignDetailListeners(outlet, products) {
  outlet.querySelector('#campaignProductsGrid')?.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const product = products.find((p) => String(p.id) === String(btn.dataset.id));
      cartStore.add(
        {
          id: parseInt(btn.dataset.id, 10) || 0,
          name: btn.dataset.name,
          price: parseFloat(btn.dataset.price) || 0,
          primaryImageUrl: btn.dataset.img,
          stockQuantity: product?.variant?.stockQuantity ?? 99,
        },
        1,
        product?.variant || null,
      );
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: `${String(btn.dataset.name).slice(0, 30)} added to cart!`, type: 'success' },
      }));
    });
  });
}

function productCardHtml(p, { campaigns, membershipCampaign }) {
  const href = Routes.productFromCatalog(p);
  const img = p.image || 'uikit-images/product-basic/1.png';
  const pricing = mapVariantPricing(p.variant, p);
  const badge = productEffectiveDiscountBadgeHtml(p, campaigns, pricing.finalPrice);
  const membership = membershipCampaign ? campaignMembershipHintHtml(membershipCampaign) : '';

  return `
<div>
  <figure class="relative">
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa style="position:relative;">
      ${badge}
      <img src="${img}" class="w-full h-full" style="object-fit:contain;" alt="${esc(p.name)}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1 overflow-hidden" style="height:40px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" style="font-size:13px;" data-spa>${esc(p.name)}</a>
      </p>
      ${membership}
      <p class="mb-2">${pricingHtml(pricing, p.currency)}</p>
      <button class="btn btn-neutral lg:w-full add-to-cart-btn"
        data-id="${p.id}" data-item-id="${p.variant ? `${p.id}-v${p.variant.id}` : p.id}"
        data-name="${String(p.name).replace(/"/g, '&quot;')}"
        data-price="${pricing.finalPrice}" data-img="${img}"
        ${p.isPurchasable === false ? 'disabled style="opacity:.5"' : ''}>Add to cart</button>
    </figcaption>
  </figure>
</div>`;
}

export async function mountCampaignDetail(outlet, params) {
  const slug = params.get('slug') || '';

  if (!hasFeature(FEATURES.CAMPAIGNS) || !slug) {
    outlet.innerHTML = `
<section class="py-10"><div class="container text-center">
  <h4 class="mb-3">Campaign not found</h4>
  <a href="${Routes.home()}" class="btn btn-primary" data-spa>Back to home</a>
</div></section>`;
    return;
  }

  const campaignBootstrap = consumeCampaignBootstrap(slug);
  const isSsrCampaign = Boolean(
    campaignBootstrap
    && outlet.getAttribute('data-storefront-ssr') === 'campaign'
    && matchesCampaignBootstrapContext(campaignBootstrap),
  );

  if (isSsrCampaign) {
    const campaign = campaignBootstrap.campaign || {};
    const products = (campaignBootstrap.products || []).map(mapListProduct);
    const activeCampaigns = sortStorefrontCampaigns(campaignBootstrap.campaigns || []);
    document.title = `${campaign.title || slug} — StoreFront`;
    wireCampaignDetailListeners(outlet, products);
    return;
  }

  outlet.innerHTML = `
<section class="bg-neutral-100 py-4">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0">
      <li><a href="${Routes.home()}" data-spa>Home</a></li>
      <li><span class="px-1">/</span><a href="${Routes.campaigns()}" data-spa>Campaigns</a></li>
      <li><span class="px-1">/</span><span id="campaignBread">Loading…</span></li>
    </ul>
  </div>
</section>
<section class="py-8">
  <div class="container" id="campaignDetailRoot">
    <div class="text-secondary py-10 text-center">Loading campaign…</div>
  </div>
</section>`;

  let campaign;
  try {
    campaign = await api.storefront.getCampaign(slug);
  } catch (err) {
    console.error('[campaign-detail] load failed:', err);
    outlet.querySelector('#campaignDetailRoot').innerHTML = `
<div class="text-center py-10">
  <h4 class="mb-3">Campaign not found</h4>
  <a href="${Routes.campaigns()}" class="btn btn-primary" data-spa>View all campaigns</a>
</div>`;
    return;
  }

  document.title = `${campaign.title} — StoreFront`;
  outlet.querySelector('#campaignBread').textContent = campaign.title;

  const endsIn = campaignEndsInDays(campaign.validUntil);
  const endsLabel =
    endsIn != null
      ? endsIn === 0
        ? 'Ends today'
        : endsIn === 1
          ? 'Ends in 1 day'
          : `Ends in ${endsIn} days`
      : '';
  const banner = previewUrl(campaign.imageUrl);

  let activeCampaigns = [];
  if (hasFeature(FEATURES.CAMPAIGNS)) {
    try {
      const campaignRes = await api.storefront.listCampaigns({ pageSize: 100 });
      activeCampaigns = sortStorefrontCampaigns(campaignRes.data || []);
    } catch (err) {
      console.warn('[campaign-detail] campaigns load failed:', err);
      activeCampaigns = [campaign];
    }
  }

  async function renderProducts(page = 1) {
    const root = outlet.querySelector('#campaignDetailRoot');
    root.innerHTML = `
<header class="mb-6">
  ${banner ? `<img src="${esc(banner)}" alt="" class="w-100% rounded mb-4" style="max-height:280px;object-fit:cover;">` : ''}
  <p class="text-primary mb-1" style="font-size:14px;font-weight:600;">${esc(campaignDiscountLabel(campaign))}</p>
  <h1 class="text-3xl mb-2">${esc(campaign.title)}</h1>
  ${campaign.description ? `<p class="text-secondary mb-3">${esc(campaign.description)}</p>` : ''}
  <p class="text-secondary mb-1" style="font-size:13px;">${esc(formatCampaignPeriod(campaign.validFrom, campaign.validUntil))}</p>
  ${endsLabel ? `<p class="text-secondary mb-0" style="font-size:13px;">${esc(endsLabel)}</p>` : ''}
</header>
<div id="campaignProductsGrid" class="row row-cols-2 lg:row-cols-3 gap-rows-8 max-sm:gap-1">
  <div class="col-12 text-secondary py-6 text-center">Loading products…</div>
</div>
<div class="d-flex my-4" id="campaignPagination"></div>`;

    try {
      const res = await api.storefront.listCampaignProducts(slug, {
        page,
        pageSize: 24,
        purchasable: true,
      });
      const products = (res.data || []).map(mapListProduct);
      const grid = root.querySelector('#campaignProductsGrid');

      if (!products.length) {
        grid.innerHTML = `<div class="col-12 text-secondary py-6 text-center">No eligible products for this campaign.</div>`;
        return;
      }

      grid.innerHTML = products
        .map((p) => `<div class="col">${productCardHtml(p, { campaigns: activeCampaigns, membershipCampaign: campaign })}</div>`)
        .join('');

      const pag = root.querySelector('#campaignPagination');
      if (pag && res.pagination) {
        const buildHref = (nextPage) => (
          nextPage <= 1
            ? Routes.campaign(slug)
            : `${Routes.campaign(slug)}?page=${nextPage}`
        );
        pag.innerHTML = paginationControls(res.pagination, { buildHref, limit: 24 });
        bindPaginationControls(pag, (nextPage) => renderProducts(nextPage));
      }

      wireCampaignDetailListeners(outlet, products);
    } catch (err) {
      console.error('[campaign-detail] products failed:', err);
      root.querySelector('#campaignProductsGrid').innerHTML =
        `<div class="col-12 text-secondary py-6 text-center">Could not load campaign products.</div>`;
    }
  }

  await renderProducts(1);
}
