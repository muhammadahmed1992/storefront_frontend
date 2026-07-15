import { api } from '../components/api.js';
import { navigate } from '../components/spa-router.js';
import {
  buildPageUrl,
  paginationControls,
  bindPaginationControls,
  DEFAULT_PAGE_SIZE,
  previewUrl,
  slugify,
} from '../utils/storefront-catalog.js';

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

function sortToApi(sortKey) {
  switch (sortKey) {
    case 'name_desc':
      return { sort: 'name', order: 'desc' };
    case 'newest':
      return { sort: 'created_at', order: 'desc' };
    case 'name_asc':
    default:
      return { sort: 'name', order: 'asc' };
  }
}

function brandCard(b) {
  const slug = b.slug || slugify(b.name);
  const img = previewUrl(b.logoUrl || b.logo_url || b.thumbnailUrl || b.thumbnail_url);
  const href = `/brands/${encodeURIComponent(slug)}`;
  return `
<div class="col">
  <a href="${href}" class="card hover:border-color-primary-300 text-decoration-none d-block h-full" data-spa>
    <div class="bg-neutral-200 d-flex flex-center" style="height:140px;">
      ${img
        ? `<img src="${img}" alt="${b.name}" style="max-height:120px;max-width:100%;object-fit:contain;">`
        : `<span class="text-secondary" style="font-size:2rem;">${(b.name || '?').charAt(0)}</span>`}
    </div>
    <div class="p-4">
      <h6 class="mb-1">${b.name}</h6>
      ${b.description ? `<p class="text-secondary mb-0" style="font-size:13px;">${b.description.slice(0, 80)}${b.description.length > 80 ? '…' : ''}</p>` : ''}
    </div>
  </a>
</div>`;
}

export async function mountBrands(outlet, params) {
  document.title = 'Brands — StoreFront';

  const search = params.get('search') || '';
  const sort = params.get('sort') || 'name_asc';
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
  const limit = Math.max(1, parseInt(params.get('limit') || String(PAGE_SIZE), 10) || PAGE_SIZE);

  outlet.innerHTML = `
<section class="py-10">
  <div class="container">
    <header class="d-flex align-items-center mb-6 flex-wrap gap-3">
      <h2 class="mb-0">Brands</h2>
      <form class="ml-auto d-flex gap-2" id="searchForm" style="max-width:360px;width:100%;">
        <input type="search" class="form-control" id="searchInput" placeholder="Search brands…" value="${search.replace(/"/g, '&quot;')}">
        <button type="submit" class="btn btn-primary">Search</button>
      </form>
    </header>

    <div class="d-flex align-items-center gap-3 mb-4">
      <label class="text-secondary" style="font-size:14px;">Sort</label>
      <select class="form-select" id="sortSelect" style="max-width:220px;">
        <option value="name_asc" ${sort === 'name_asc' ? 'selected' : ''}>Name A–Z</option>
        <option value="name_desc" ${sort === 'name_desc' ? 'selected' : ''}>Name Z–A</option>
        <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option>
      </select>
      <span id="resultsCount" class="text-secondary ml-auto" style="font-size:14px;">Loading…</span>
    </div>

    <div class="row row-cols-2 md:row-cols-3 lg:row-cols-4 gap-4" id="brandGrid">
      <div class="col-12 py-10 text-center text-secondary">Loading brands…</div>
    </div>

    <div class="d-flex my-6" id="pagination"></div>
  </div>
</section>
`;

  const grid = outlet.querySelector('#brandGrid');
  const countEl = outlet.querySelector('#resultsCount');
  const paginationEl = outlet.querySelector('#pagination');
  const sortApi = sortToApi(sort);

  let brands = [];
  let pagination = null;
  let loadError = null;

  try {
    const res = await api.brands.list({
      page,
      limit,
      search: search || undefined,
      sort: sortApi.sort,
      order: sortApi.order,
      status: 'active',
    });
    brands = res.data || [];
    pagination = res.pagination;
  } catch (err) {
    loadError = err;
    console.error('[brands-view] load failed:', err);
  }

  if (loadError) {
    grid.innerHTML = `<div class="col-12 py-10 text-center"><p class="text-secondary mb-3">Could not load brands.</p><button class="btn btn-primary" id="retryBtn">Retry</button></div>`;
    countEl.textContent = '';
    outlet.querySelector('#retryBtn')?.addEventListener('click', () => navigate('brands', Object.fromEntries(params.entries())));
    return;
  }

  const total = pagination?.total ?? brands.length;
  countEl.textContent = total ? `${total} brands` : 'No brands';

  if (!brands.length) {
    grid.innerHTML = `<div class="col-12 py-10 text-center text-secondary">No brands found.</div>`;
  } else {
    grid.innerHTML = brands.map(brandCard).join('');
  }

  if (pagination) {
    paginationEl.innerHTML = paginationControls(pagination, {
      buildHref: (p) => buildPageUrl('/brands', {
        search: search || undefined,
        sort: sort !== 'name_asc' ? sort : undefined,
        limit: limit !== PAGE_SIZE ? limit : undefined,
        page: p,
      }),
      limit,
    });
    bindPaginationControls(outlet, (nextLimit) => {
      navigate('brands', {
        search: search || undefined,
        sort: sort !== 'name_asc' ? sort : undefined,
        limit: nextLimit,
        page: 1,
      });
    });
  }

  outlet.querySelector('#searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = outlet.querySelector('#searchInput')?.value.trim();
    navigate('brands', { search: q || undefined, sort: sort !== 'name_asc' ? sort : undefined, page: 1 });
  });

  outlet.querySelector('#sortSelect')?.addEventListener('change', (e) => {
    navigate('brands', {
      search: search || undefined,
      sort: e.target.value,
      page: 1,
    });
  });
}
