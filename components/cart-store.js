/**
 * Shared cart state backed by localStorage.
 * Dispatch 'cart:updated' on window when cart changes.
 */

const KEY = 'StoreFront_cart';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}

function save(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('cart:updated', { detail: { items } }));
}

export function getCart() { return load(); }

export function addToCart(product, qty = 1) {
  const items = load();
  const idx = items.findIndex(i => i.id === product.id);
  if (idx > -1) {
    items[idx].qty += qty;
  } else {
    items.push({ ...product, qty });
  }
  save(items);
}

export function removeFromCart(productId) {
  save(load().filter(i => i.id !== productId));
}

export function updateQty(productId, qty) {
  const items = load();
  const idx = items.findIndex(i => i.id === productId);
  if (idx > -1) {
    if (qty <= 0) items.splice(idx, 1);
    else items[idx].qty = qty;
  }
  save(items);
}

export function clearCart() { save([]); }

export function cartTotal(items) {
  return items.reduce((s, i) => s + (i.price * i.qty), 0);
}

export function cartCount(items) {
  return items.reduce((s, i) => s + i.qty, 0);
}
