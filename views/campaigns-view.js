import { api } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  sortStorefrontCampaigns,
  campaignDiscountLabel,
  formatCampaignPeriod,
} from '../utils/campaign-storefront.js';
import { previewUrl } from '../utils/storefront-catalog.js';
import { buildCampaignsIndexBreadcrumbs, renderBreadcrumbBar } from '../ui/breadcrumb.js';
import { renderInlineLoading, renderInlineError } from '../ui/state.js';
import { escHtml } from '../ui/html.js';
import { updatePageSeo, staticPageMetaDescription } from '../utils/page-seo.js';

export async function mountCampaigns(outlet) {
  updatePageSeo({
    title: 'Campaigns — StoreFront',
    description: staticPageMetaDescription('Campaigns and special offers'),
  });

  if (!hasFeature(FEATURES.CAMPAIGNS)) {
    outlet.innerHTML = `
<section class="py-10">
  <div class="container text-center">
    <h4 class="mb-3">Campaigns unavailable</h4>
    <a href="${Routes.home()}" class="btn btn-primary" data-spa>Back to home</a>
  </div>
</section>`;
    return;
  }

  outlet.innerHTML = `
${renderBreadcrumbBar(buildCampaignsIndexBreadcrumbs(), { pyClass: 'py-4' })}
<section class="py-8">
  <div class="container">
    <header class="mb-6">
      <h2 class="text-3xl mb-2">Active campaigns</h2>
      <p class="text-secondary mb-0">Browse current offers and shop eligible products.</p>
    </header>
    <div id="campaignsList" class="row row-cols-1 md:row-cols-2 lg:row-cols-3 gap-4">
      <div class="col-12 text-secondary">Loading campaigns…</div>
    </div>
  </div>
</section>`;

  try {
    const res = await api.storefront.listCampaigns({ pageSize: 50 });
    const campaigns = sortStorefrontCampaigns(res.data || []);
    const list = outlet.querySelector('#campaignsList');

    if (!campaigns.length) {
      list.innerHTML = `<div class="col-12 text-secondary">No active campaigns right now.</div>`;
      return;
    }

    list.innerHTML = campaigns
      .map((c) => {
        const href = Routes.campaign(c.slug || c.id);
        const img = previewUrl(c.imageUrl);
        return `
<div class="col">
  <article class="card h-full overflow-hidden">
    ${img ? `<a href="${href}" data-spa><img src="${escHtml(img)}" alt="" class="w-100%" style="height:160px;object-fit:cover;"></a>` : ''}
    <div class="p-4 d-grid gap-2">
      <p class="text-primary mb-0" style="font-size:13px;font-weight:600;">${escHtml(campaignDiscountLabel(c))}</p>
      <h5 class="mb-1"><a href="${href}" class="text-initial text-decoration-none" data-spa>${escHtml(c.title)}</a></h5>
      ${c.description ? `<p class="text-secondary mb-0" style="font-size:13px;">${escHtml(c.description)}</p>` : ''}
      <p class="text-secondary mb-0" style="font-size:12px;">${escHtml(formatCampaignPeriod(c.validFrom, c.validUntil))}</p>
      <a href="${href}" class="btn btn-neutral btn-sm mt-2" data-spa>Shop Now</a>
    </div>
  </article>
</div>`;
      })
      .join('');
  } catch (err) {
    console.error('[campaigns-view] load failed:', err);
    outlet.querySelector('#campaignsList').innerHTML =
      `<div class="col-12 text-secondary">Could not load campaigns.</div>`;
  }
}
