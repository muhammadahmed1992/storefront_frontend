import { api } from '../components/api.js';
import { Routes } from '../utils/routing/navigation.js';
import { hasFeature, FEATURES } from '../utils/features.js';
import {
  sortStorefrontCampaigns,
  campaignDiscountLabel,
  formatCampaignPeriod,
} from '../utils/campaign-storefront.js';
import { previewUrl } from '../utils/storefront-catalog.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function mountCampaigns(outlet) {
  document.title = 'Campaigns — StoreFront';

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
<section class="bg-neutral-100 py-4">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1 flex-wrap mb-0">
      <li><a href="${Routes.home()}" data-spa>Home</a></li>
      <li><span class="px-1">/</span><span>Campaigns</span></li>
    </ul>
  </div>
</section>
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
    ${img ? `<a href="${href}" data-spa><img src="${esc(img)}" alt="" class="w-100%" style="height:160px;object-fit:cover;"></a>` : ''}
    <div class="p-4 d-grid gap-2">
      <p class="text-primary mb-0" style="font-size:13px;font-weight:600;">${esc(campaignDiscountLabel(c))}</p>
      <h5 class="mb-1"><a href="${href}" class="text-initial text-decoration-none" data-spa>${esc(c.title)}</a></h5>
      ${c.description ? `<p class="text-secondary mb-0" style="font-size:13px;">${esc(c.description)}</p>` : ''}
      <p class="text-secondary mb-0" style="font-size:12px;">${esc(formatCampaignPeriod(c.validFrom, c.validUntil))}</p>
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
