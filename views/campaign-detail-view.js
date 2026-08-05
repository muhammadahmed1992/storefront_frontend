import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import { renderProductCard } from '../ui/product/product-card.js';
import {
  buildCampaignDetailBreadcrumbs,
  renderBreadcrumbBar,
} from '../ui/breadcrumb.js';
import { renderCenteredLoading, renderInlineError } from '../ui/state.js';
import { escHtml } from '../ui/html.js';
import {
  campaignDiscountLabel,
  formatCampaignPeriod,
  campaignEndsInDays,
  sortStorefrontCampaigns,
} from '../utils/campaign-storefront.js';
import {
  mapListProduct,
  previewUrl,
  paginationControls,
  bindPaginationControls,
} from '../utils/storefront-catalog.js';
import { consumeCampaignBootstrap } from '../utils/storefront-bootstrap.js';
import { updatePageSeo, campaignMetaDescription } from '../utils/page-seo.js';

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
    updatePageSeo({
      title: `${campaign.title || slug} — StoreFront`,
      description: campaignMetaDescription(campaign),
    });
    wireCampaignDetailListeners(outlet, products);
    return;
  }

  outlet.innerHTML = `
${renderBreadcrumbBar(buildCampaignDetailBreadcrumbs('Loading…', { titleId: 'campaignBread' }), { pyClass: 'py-4' })}
<section class="py-8">
  <div class="container" id="campaignDetailRoot">
    ${renderCenteredLoading('Loading campaign…')}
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

  updatePageSeo({
    title: `${campaign.title} — StoreFront`,
    description: campaignMetaDescription(campaign),
  });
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
  ${banner ? `<img src="${escHtml(banner)}" alt="" class="w-100% rounded mb-4" style="max-height:280px;object-fit:cover;">` : ''}
  <p class="text-primary mb-1" style="font-size:14px;font-weight:600;">${escHtml(campaignDiscountLabel(campaign))}</p>
  <h1 class="text-3xl mb-2">${escHtml(campaign.title)}</h1>
  ${campaign.description ? `<p class="text-secondary mb-3">${escHtml(campaign.description)}</p>` : ''}
  <p class="text-secondary mb-1" style="font-size:13px;">${escHtml(formatCampaignPeriod(campaign.validFrom, campaign.validUntil))}</p>
  ${endsLabel ? `<p class="text-secondary mb-0" style="font-size:13px;">${escHtml(endsLabel)}</p>` : ''}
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
        .map((p) => `<div class="col">${renderProductCard(p, { variant: 'campaign', campaigns: activeCampaigns, membershipCampaign: campaign, esc: true })}</div>`)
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
        renderInlineError('Could not load campaign products.');
    }
  }

  await renderProducts(1);
}
