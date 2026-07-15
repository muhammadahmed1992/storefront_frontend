import { api } from '../components/api.js';
import { cartStore } from '../components/api.js';
import { navigate, silentReplace } from '../components/spa-router.js';
import {
  mapListProduct,
  previewUrl,
  productHref,
  slugify,
} from '../utils/storefront-catalog.js';

function relatedCardHtml(p) {
  const href = productHref(p);
  const img = p.image || 'uikit-images/product-basic/1.png';
  return `
<div>
  <figure class="relative">
    <a href="${href}" class="d-block overflow-hidden rounded bg-neutral-200 h-80 max-sm:h-60" data-spa>
      <img src="${img}" class="w-full h-full" style="object-fit:contain;" alt="${p.name}" loading="lazy">
    </a>
    <figcaption class="py-3 d-grid gap-1">
      <p class="mb-1" style="height:40px;overflow:hidden;font-size:13px;">
        <a href="${href}" class="text-initial hover:text-primary text-decoration-none" data-spa>${p.name}</a>
      </p>
      <p class="mb-2"><strong class="text-lg text-primary">$${Number(p.price || 0).toFixed(2)}</strong></p>
      <button class="btn btn-neutral w-full add-related-btn"
        data-id="${p.id}" data-name="${String(p.name).replace(/"/g, '&quot;')}"
        data-price="${p.price}" data-img="${img}"
        ${p.isPurchasable === false ? 'disabled style="opacity:.5"' : ''}>Add to cart</button>
    </figcaption>
  </figure>
</div>`;
}

async function resolveProduct(params) {
  const id = params.get('id');
  const slug = params.get('slug');

  if (id && /^\d+$/.test(id)) {
    return api.products.get(id);
  }

  if (slug) {
    const res = await api.products.list({ search: slug, limit: 50, purchasable: true });
    const items = res.data || [];
    const match = items.find((p) => String(p.slug || '').toLowerCase() === slug.toLowerCase())
      || items.find((p) => slugify(p.name) === slug.toLowerCase());
    if (match) {
      return api.products.get(match.id);
    }
  }

  throw new Error('Product not found');
}

function pickVariant(product, skuParam) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (!variants.length) return null;
  if (skuParam) {
    const bySku = variants.find((v) => String(v.sku || '').toLowerCase() === skuParam.toLowerCase());
    if (bySku) return bySku;
  }
  return variants.find((v) => v.isActive !== false) || variants[0];
}

function variantLabel(v) {
  const attrs = v.attributes || v.attrs || [];
  if (attrs.length) {
    return attrs.map((a) => a.attributeValue || a.value).filter(Boolean).join(' / ');
  }
  return v.sku || `Variant ${v.id}`;
}

export async function mountProduct(outlet, params) {
  const categorySlug = params.get('category') || '';
  const slug = params.get('slug') || '';
  const skuParam = params.get('sku') || '';

  outlet.innerHTML = `
<section class="bg-neutral-100 py-4">
  <div class="container">
    <ul class="d-flex links-color-secondary text-secondary gap-1">
      <li><a href="/" data-spa>Home</a></li>
      <li><span class="px-1">/</span><a href="/products" data-spa>Products</a></li>
      <li><span class="px-1">/</span><span id="breadProduct">Loading…</span></li>
    </ul>
  </div>
</section>
<section class="py-10">
  <div class="container">
    <div id="productContent" class="text-center py-10 text-secondary">Loading product…</div>
  </div>
</section>
`;

  let product;
  try {
    product = await resolveProduct(params);
  } catch (err) {
    console.error('[product-detail] load failed:', err);
    outlet.querySelector('#productContent').innerHTML = `
<div class="py-10 text-center">
  <h5 class="mb-3">Product not found</h5>
  <p class="text-secondary mb-4">This product may be unavailable or the link is incorrect.</p>
  <a href="/products" class="btn btn-primary" data-spa>Browse products</a>
</div>`;
    outlet.querySelector('#breadProduct').textContent = 'Not found';
    return;
  }

  const catSlug = categorySlug || slugify(product.categoryName || product.category_name || '');
  const catHref = catSlug ? `/${encodeURIComponent(catSlug)}` : '/products';

  let selectedVariant = pickVariant(product, skuParam);
  const images = (product.images || []).slice().sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
  });
  const imageUrls = images.length
    ? images.map((img) => previewUrl(img.imageUrl || img.image_url))
    : [previewUrl(product.primaryImageUrl || product.primary_image_url) || 'uikit-images/product-basic/1.png'];

  function updateVariantUI() {
    const price = Number(selectedVariant?.price ?? selectedVariant?.sellingPrice ?? 0);
    const showMrp = product.showMrp === true;
    const discountEnabled = selectedVariant?.discountEnabled === true;
    const mrp = showMrp ? Number(selectedVariant?.mrp ?? price) : 0;
    const hasDiscount = discountEnabled && showMrp && mrp > price;
    const stock = selectedVariant?.stockQuantity ?? selectedVariant?.stock_quantity ?? 0;
    const purchasable = product.isPurchasable !== false && selectedVariant?.isActive !== false && stock > 0;
    const displayTitle = selectedVariant?.displayName || product.name;

    document.title = `${displayTitle} — StoreFront`;
    outlet.querySelector('#breadProduct').textContent = displayTitle.slice(0, 40) + (displayTitle.length > 40 ? '…' : '');

    const priceEl = outlet.querySelector('#priceDisplay');
    const mrpEl = outlet.querySelector('#mrpDisplay');
    const saveEl = outlet.querySelector('#saveDisplay');
    const stockEl = outlet.querySelector('#stockDisplay');
    const titleEl = outlet.querySelector('#productTitle');
    const addBtn = outlet.querySelector('#addToCartBtn');
    const buyBtn = outlet.querySelector('#buyNowBtn');

    if (titleEl) titleEl.textContent = displayTitle;
    if (priceEl) priceEl.textContent = `$${price.toFixed(2)}`;
    if (mrpEl) {
      mrpEl.textContent = hasDiscount ? `$${mrp.toFixed(2)}` : '';
      mrpEl.style.display = hasDiscount ? '' : 'none';
    }
    if (saveEl) {
      saveEl.textContent = hasDiscount
        ? `You save $${(mrp - price).toFixed(2)} (${Math.round(((mrp - price) / mrp) * 100)}% off)`
        : '';
      saveEl.style.display = hasDiscount ? '' : 'none';
    }
    if (stockEl) {
      stockEl.className = purchasable ? 'text-green d-flex align-items-center mb-3' : 'text-secondary d-flex align-items-center mb-3';
      stockEl.innerHTML = `${purchasable ? 'In stock' : (stock <= 0 ? 'Out of stock' : 'Currently unavailable')}${selectedVariant?.sku ? `<span class="text-muted ml-2">• SKU: ${selectedVariant.sku}</span>` : ''}`;
    }
    if (addBtn) addBtn.disabled = !purchasable;
    if (buyBtn) buyBtn.disabled = !purchasable;
  }

  const mainImg = imageUrls[0];
  const initialPrice = Number(selectedVariant?.price ?? selectedVariant?.sellingPrice ?? 0);
  const initialShowMrp = product.showMrp === true;
  const initialDiscount = selectedVariant?.discountEnabled === true;
  const initialMrp = initialShowMrp ? Number(selectedVariant?.mrp ?? initialPrice) : 0;
  const initialHasDiscount = initialDiscount && initialShowMrp && initialMrp > initialPrice;
  const initialStock = selectedVariant?.stockQuantity ?? selectedVariant?.stock_quantity ?? 0;
  const initialPurchasable = product.isPurchasable !== false && selectedVariant?.isActive !== false && initialStock > 0;
  const displayTitle = selectedVariant?.displayName || product.name;

  document.title = `${displayTitle} — StoreFront`;
  outlet.querySelector('#breadProduct').textContent = displayTitle.slice(0, 40) + (displayTitle.length > 40 ? '…' : '');

  outlet.querySelector('#productContent').innerHTML = `
<div class="row">

  <aside class="lg:col-5 md:col-6">
    <figure class="gallery-wrap mb-5 lg:mb-0">
      <a href="${mainImg}" class="d-block bg-neutral-200 rounded" style="height:450px;">
        <img src="${mainImg}" alt="${displayTitle}" class="w-full h-full rounded" style="object-fit:contain;" id="mainImg">
      </a>
      ${imageUrls.length > 1 ? `
      <div class="my-3 gap-1 overflow-auto whitespace-nowrap scrollbar-thin text-center">
        ${imageUrls.map((src, i) => `
        <a href="#" class="item-thumb hover:opacity-80 thumb-btn" data-src="${src}">
          <img class="rounded" height="70" src="${src}" alt="Thumb ${i + 1}" style="object-fit:contain;">
        </a>`).join('')}
      </div>` : ''}
    </figure>
  </aside>

  <main class="lg:col-4 md:col-6">
    <article>
      <h5 class="mt-2" id="productTitle">${displayTitle}</h5>
      ${product.brandName ? `<p class="text-secondary mb-2"><a href="/brands/${encodeURIComponent(slugify(product.brandName))}" data-spa>${product.brandName}</a></p>` : ''}
      ${product.categoryName ? `<p class="text-secondary mb-2"><a href="${catHref}" data-spa>${product.categoryName}</a></p>` : ''}

      <p id="stockDisplay" class="${initialPurchasable ? 'text-green' : 'text-secondary'} d-flex align-items-center mb-3">
        ${initialPurchasable ? 'In stock' : (initialStock <= 0 ? 'Out of stock' : 'Currently unavailable')}
        ${selectedVariant?.sku ? `<span class="text-muted ml-2">• SKU: ${selectedVariant.sku}</span>` : ''}
      </p>

      ${product.description ? `<p class="my-4 text-secondary">${product.description}</p>` : ''}

      ${(product.variants || []).length > 1 ? `
      <div class="mb-4">
        <p class="form-label font-semibold mb-2">Variant</p>
        <select class="form-select" id="variantSelect">
          ${product.variants.map((v) => `<option value="${v.id}" ${v.id === selectedVariant?.id ? 'selected' : ''}>${variantLabel(v)} — $${Number(v.price ?? 0).toFixed(2)}</option>`).join('')}
        </select>
      </div>` : ''}

      ${(product.attributes || []).length ? `
      <ul class="my-4 list-style-disc list-postion-inside d-flex flex-col gap-1">
        ${product.attributes.map((a) => `<li><strong>${a.attributeTypeName || a.name || 'Attribute'}:</strong> ${a.attributeValue || a.valueString || a.value || '—'}</li>`).join('')}
      </ul>` : ''}

      ${(product.ingredients || []).length ? `
      <div class="mb-4">
        <p class="form-label font-semibold mb-2">Ingredients</p>
        <ul class="list-style-disc list-postion-inside">
          ${product.ingredients.map((ing) => `<li>${ing.name}${ing.concentration ? ` (${ing.concentration})` : ''}</li>`).join('')}
        </ul>
      </div>` : ''}

      <div class="mb-5">
        <p class="form-label font-semibold mb-3">Quantity:</p>
        <div class="d-flex">
          <button class="btn btn-icon btn-default rounded-right-0" id="qtyMinus" style="margin-right:-1px;">−</button>
          <input class="form-control rounded-0 text-center flex-shrink" id="qtyInput" value="1" min="1" max="99" type="number" style="max-width:60px;position:relative;z-index:10;">
          <button class="btn btn-icon btn-default rounded-left-0" id="qtyPlus" style="margin-left:-1px;">+</button>
        </div>
      </div>
    </article>
  </main>

  <aside class="lg:col-3 md:col-6">
    <div class="card p-4 border-primary border-width-2">
      <div class="mb-1">
        <strong class="text-xl" id="priceDisplay">$${initialPrice.toFixed(2)}</strong>
        <del class="text-muted text-lg ml-2" id="mrpDisplay" ${initialHasDiscount ? '' : 'style="display:none"'}>${initialHasDiscount ? `$${initialMrp.toFixed(2)}` : ''}</del>
      </div>
      <p class="text-green text-sm mb-3" id="saveDisplay" ${initialHasDiscount ? '' : 'style="display:none"'}>${initialHasDiscount ? `You save $${(initialMrp - initialPrice).toFixed(2)} (${Math.round(((initialMrp - initialPrice) / initialMrp) * 100)}% off)` : ''}</p>
      <p class="text-sm text-secondary mb-4">Price per piece, includes VAT</p>

      <div class="d-grid gap-2">
        <button class="btn btn-primary" id="addToCartBtn" ${!initialPurchasable ? 'disabled' : ''}>Add to cart</button>
        <button class="btn btn-primary-subtle" id="buyNowBtn" ${!initialPurchasable ? 'disabled' : ''}>Buy now</button>
      </div>
    </div>
  </aside>

</div>

<hr class="mt-8">

<div class="row pt-8">
  <div class="lg:col-12">
    <article class="article-wrap">
      <h5 class="mb-2">Detailed information</h5>
      <p class="text-secondary">${product.description || 'No additional details available.'}</p>
      ${(product.attributes || []).length ? `
      <table class="table border-top mt-4">
        ${product.attributes.map((a) => `<tr><th>${a.attributeTypeName || a.name || 'Attribute'}</th><td>${a.attributeValue || a.valueString || a.value || '—'}</td></tr>`).join('')}
      </table>` : ''}
      ${(product.ingredients || []).length ? `
      <h6 class="mt-4 mb-2">Ingredients</h6>
      <table class="table border-top">
        ${product.ingredients.map((ing) => `<tr><th>${ing.name}</th><td>${ing.concentration || '—'}</td></tr>`).join('')}
      </table>` : ''}
    </article>
  </div>
</div>

<br>

<div id="relatedSection">
  <h5 class="mb-5 text-xl">You may also like</h5>
  <div class="row row-cols-2 lg:row-cols-4 gap-rows-8 max-sm:gap-1" id="relatedGrid">
    <div class="col-12 text-secondary">Loading related products…</div>
  </div>
</div>
`;

  outlet.querySelectorAll('.thumb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      outlet.querySelector('#mainImg').src = btn.dataset.src;
    });
  });

  const qtyInput = outlet.querySelector('#qtyInput');
  outlet.querySelector('#qtyMinus')?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
  });
  outlet.querySelector('#qtyPlus')?.addEventListener('click', () => {
    qtyInput.value = Math.min(99, (parseInt(qtyInput.value, 10) || 1) + 1);
  });

  outlet.querySelector('#variantSelect')?.addEventListener('change', (e) => {
    const vid = parseInt(e.target.value, 10);
    selectedVariant = product.variants.find((v) => v.id === vid) || selectedVariant;
    if (selectedVariant?.sku && catSlug && slug) {
      silentReplace('product', { category: catSlug, slug, sku: selectedVariant.sku });
    }
    updateVariantUI();
  });

  function doAddToCart() {
    const stock = selectedVariant?.stockQuantity ?? selectedVariant?.stock_quantity ?? 0;
    const purchasable = product.isPurchasable !== false && selectedVariant?.isActive !== false && stock > 0;
    if (!purchasable) return;
    const qty = parseInt(qtyInput?.value || '1', 10) || 1;
    const lineName = selectedVariant?.displayName || product.name;
    const price = Number(selectedVariant?.price ?? selectedVariant?.sellingPrice ?? 0);
    const mrp = product.showMrp ? Number(selectedVariant?.mrp ?? price) : 0;
    cartStore.add(
      {
        id: product.id,
        name: lineName,
        price,
        mrp,
        primaryImageUrl: mainImg,
        stockQuantity: stock,
      },
      qty,
      selectedVariant,
    );
    window.dispatchEvent(new CustomEvent('toast:show', {
      detail: { message: `${lineName.slice(0, 30)} added to cart!`, type: 'success' },
    }));
  }

  outlet.querySelector('#addToCartBtn')?.addEventListener('click', doAddToCart);
  outlet.querySelector('#buyNowBtn')?.addEventListener('click', () => {
    doAddToCart();
    navigate('cart');
  });

  try {
    const relatedQuery = {
      limit: 8,
      purchasable: true,
      categoryId: product.categoryId || product.category_id || undefined,
    };
    const relatedRes = await api.products.list(relatedQuery);
    let related = (relatedRes.data || [])
      .filter((p) => p.id !== product.id)
      .map(mapListProduct);

    if (related.length < 4 && product.brandId) {
      const brandRes = await api.products.list({
        limit: 8,
        purchasable: true,
        brandId: product.brandId || product.brand_id,
      });
      const brandRelated = (brandRes.data || [])
        .filter((p) => p.id !== product.id && !related.some((r) => r.id === p.id))
        .map(mapListProduct);
      related = [...related, ...brandRelated].slice(0, 8);
    }

    const relatedGrid = outlet.querySelector('#relatedGrid');
    if (!relatedGrid) return;

    if (!related.length) {
      outlet.querySelector('#relatedSection').innerHTML = '';
      return;
    }

    relatedGrid.innerHTML = related.map(relatedCardHtml).join('');

    relatedGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.add-related-btn');
      if (!btn || btn.disabled) return;
      const { id, name, price, img } = btn.dataset;
      const item = related.find((p) => String(p.id) === String(id));
      cartStore.add(
        {
          id: parseInt(id, 10) || 0,
          name,
          price: parseFloat(price) || 0,
          primaryImageUrl: img,
          stockQuantity: item?.variant?.stockQuantity ?? 99,
        },
        1,
        item?.variant || null,
      );
      window.dispatchEvent(new CustomEvent('toast:show', {
        detail: { message: `${name.slice(0, 30)} added to cart!`, type: 'success' },
      }));
    });
  } catch (err) {
    console.error('[product-detail] related products failed:', err);
    const relatedGrid = outlet.querySelector('#relatedGrid');
    if (relatedGrid) {
      relatedGrid.innerHTML = '<div class="col-12 text-secondary">Could not load related products.</div>';
    }
  }
}
