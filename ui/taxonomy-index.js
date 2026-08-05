/**
 * Shared taxonomy index (categories / brands listing pages).
 */
import { api } from '../components/api.js';
import {
  goToIndexListing,
  createIndexListingContext,
  buildIndexListingPageHref,
  compositeToCanonical,
  VIEWS,
  Routes,
} from '../utils/routing/navigation.js';
import {
  paginationControls,
  bindPaginationControls,
  DEFAULT_PAGE_SIZE,
  previewUrl,
  slugify,
} from '../utils/storefront-catalog.js';
import { updatePageSeo, listingMetaDescription } from '../utils/page-seo.js';
import { escHtml } from './html.js';
import { renderGridError, renderGridEmpty, renderGridLoading, bindRetryButton } from './state.js';

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

function sortToApi(sortKey) {
  return compositeToCanonical(sortKey, 'index');
}

function renderTaxonomyCard(item, config) {
  const slug = item.slug || slugify(item.name);
  const img = config.getImageUrl(item);
  const href = config.getHref(item, slug);
  return `
<div class="col">
  <a href="${escHtml(href)}" class="card hover:border-color-primary-300 text-decoration-none d-block h-full" data-spa>
    <div class="bg-neutral-200 d-flex flex-center" style="height:140px;">
      ${img
        ? `<img src="${escHtml(img)}" alt="${escHtml(item.name)}" style="max-height:120px;max-width:100%;object-fit:contain;">`
        : `<span class="text-secondary" style="font-size:2rem;">${escHtml((item.name || '?').charAt(0))}</span>`}
    </div>
    <div class="p-4">
      <h6 class="mb-1">${escHtml(item.name)}</h6>
      ${item.description ? `<p class="text-secondary mb-0" style="font-size:13px;">${escHtml(item.description.slice(0, 80))}${item.description.length > 80 ? '…' : ''}</p>` : ''}
    </div>
  </a>
</div>`;
}

/**
 * @param {'categories'|'brands'} type
 */
export function getTaxonomyIndexConfig(type) {
  if (type === 'brands') {
    return {
      view: VIEWS.BRANDS,
      title: 'Brands',
      documentTitle: 'Brands — StoreFront',
      searchPlaceholder: 'Search brands…',
      gridId: 'brandGrid',
      countSingular: 'brand',
      countPlural: 'brands',
      loadingMessage: 'Loading brands…',
      errorMessage: 'Could not load brands.',
      emptyMessage: 'No brands found.',
      fetchList: (query) => api.brands.list(query),
      getImageUrl: (item) => previewUrl(item.logoUrl || item.logo_url || item.thumbnailUrl || item.thumbnail_url),
      getHref: (item, slug) => Routes.brandListing(slug),
    };
  }

  return {
    view: VIEWS.CATEGORIES,
    title: 'Categories',
    documentTitle: 'Categories — StoreFront',
    searchPlaceholder: 'Search categories…',
    gridId: 'categoryGrid',
    countSingular: 'category',
    countPlural: 'categories',
    loadingMessage: 'Loading categories…',
    errorMessage: 'Could not load categories.',
    emptyMessage: 'No categories found.',
    fetchList: (query) => api.categories.list(query),
    getImageUrl: (item) => previewUrl(item.imageUrl || item.image_url || item.thumbnailUrl || item.thumbnail_url),
    getHref: (item, slug) => Routes.categoryListing(slug),
  };
}

export async function mountTaxonomyIndex(outlet, params, type) {
  const config = getTaxonomyIndexConfig(type);
  updatePageSeo({
    title: config.documentTitle,
    description: listingMetaDescription(config.title),
  });

  const state = createIndexListingContext(params, `${type}Index`);
  const { search, sort, page, pageSize } = state;

  outlet.innerHTML = `
<section class="py-10">
  <div class="container">
    <header class="d-flex align-items-center mb-6 flex-wrap gap-3">
      <h2 class="mb-0">${escHtml(config.title)}</h2>
      <form class="ml-auto d-flex gap-2" id="searchForm" style="max-width:360px;width:100%;">
        <input type="search" class="form-control" id="searchInput" placeholder="${escHtml(config.searchPlaceholder)}" value="${search.replace(/"/g, '&quot;')}">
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

    <div class="row row-cols-2 md:row-cols-3 lg:row-cols-4 gap-4" id="${config.gridId}">
      ${renderGridLoading(config.loadingMessage)}
    </div>

    <div class="d-flex my-6" id="pagination"></div>
  </div>
</section>
`;

  const grid = outlet.querySelector(`#${config.gridId}`);
  const countEl = outlet.querySelector('#resultsCount');
  const paginationEl = outlet.querySelector('#pagination');
  const sortApi = sortToApi(sort);

  let items = [];
  let pagination = null;
  let loadError = null;

  try {
    const res = await config.fetchList({
      page,
      pageSize,
      search: search || undefined,
      sortBy: sortApi.sortBy,
      sortDir: sortApi.sortDir,
      status: 'active',
    });
    items = res.data || [];
    pagination = res.pagination;
  } catch (err) {
    loadError = err;
    console.error(`[${type}-view] load failed:`, err);
  }

  if (loadError) {
    grid.innerHTML = renderGridError(config.errorMessage);
    countEl.textContent = '';
    bindRetryButton(outlet, 'retryBtn', () => goToIndexListing(config.view, state));
    return;
  }

  const total = pagination?.total ?? items.length;
  countEl.textContent = total
    ? `${total} ${total === 1 ? config.countSingular : config.countPlural}`
    : `No ${config.countPlural}`;

  if (!items.length) {
    grid.innerHTML = renderGridEmpty(config.emptyMessage);
  } else {
    grid.innerHTML = items.map((item) => renderTaxonomyCard(item, config)).join('');
  }

  if (pagination) {
    paginationEl.innerHTML = paginationControls(pagination, {
      buildHref: (p) => buildIndexListingPageHref(config.view, state, p),
      limit: pageSize,
    });
    bindPaginationControls(outlet, (nextLimit) => {
      goToIndexListing(config.view, state, { pageSize: nextLimit, page: 1 });
    });
  }

  outlet.querySelector('#searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = outlet.querySelector('#searchInput')?.value.trim();
    goToIndexListing(config.view, state, { search: q || undefined, page: 1 });
  });

  outlet.querySelector('#sortSelect')?.addEventListener('change', (e) => {
    goToIndexListing(config.view, state, { sort: e.target.value, page: 1 });
  });
}
