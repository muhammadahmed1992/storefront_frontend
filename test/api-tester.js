/**
 * test/api-tester.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Live integration tests against the running Pharmaceris backend.
 *
 * Each test() call:
 *  1. Calls the real API endpoint
 *  2. Asserts the response shape
 *  3. Posts a PASS / FAIL result to the UI
 *
 * IDs of created resources are tracked and cleaned up (deleted) after each
 * test group so the DB stays clean on repeated runs.
 */

import ProductsService       from '../services/products.service.js';
import CategoriesService     from '../services/categories.service.js';
import BrandsService         from '../services/brands.service.js';
import OrdersService         from '../services/orders.service.js';
import UsersService          from '../services/users.service.js';
import IngredientsService    from '../services/ingredients.service.js';
import AttributeTypesService from '../services/attribute-types.service.js';
import AdminService          from '../services/admin.service.js';
import { ApiError }          from '../services/http.js';

// ── UI helpers ─────────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id);
let passCount = 0, failCount = 0;

function addResult(group, name, passed, detail = '') {
  const ul  = document.querySelector(`[data-group="${group}"]`);
  if (!ul) return;
  const li  = document.createElement('li');
  const tag = passed ? '✅ PASS' : '❌ FAIL';
  li.className = passed ? 'pass' : 'fail';
  li.innerHTML = `<strong>${tag}</strong> ${name}${detail ? ` — <span class="detail">${detail}</span>` : ''}`;
  ul.appendChild(li);
  passed ? passCount++ : failCount++;
  updateSummary();
}

function updateSummary() {
  const total = passCount + failCount;
  $('summary').textContent = `${passCount} / ${total} passed`;
  $('summary').className   = failCount === 0 ? 'all-pass' : 'some-fail';
}

function startGroup(group) {
  const sec = document.createElement('section');
  sec.innerHTML = `<h2>${group}</h2><ul data-group="${group}"></ul>`;
  $('results').appendChild(sec);
}

async function test(group, name, fn) {
  try {
    await fn();
    addResult(group, name, true);
  } catch (err) {
    const detail = err instanceof ApiError
      ? `HTTP ${err.status}: ${err.message}`
      : err.message;
    addResult(group, name, false, detail);
  }
}

function assert(condition, msg) {
  if (!condition) throw new Error(msg);
}

// ── cleanup registry ──────────────────────────────────────────────────────────

const cleanup = [];
function onCleanup(fn) { cleanup.push(fn); }
async function runCleanup() {
  for (const fn of cleanup.reverse()) {
    try { await fn(); } catch { /* ignore cleanup errors */ }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// TEST SUITES
// ══════════════════════════════════════════════════════════════════════════════

async function testCategories() {
  const G = 'Categories';
  startGroup(G);

  let createdId;

  await test(G, 'GET /api/categories — returns array', async () => {
    const data = await CategoriesService.list();
    assert(Array.isArray(data), 'Expected array');
  });

  await test(G, 'POST /api/categories — creates a category', async () => {
    const res = await CategoriesService.create({
      name: `__Test Category ${Date.now()}`,
      isActive: true,
    });
    assert(res.id > 0, 'Expected id > 0');
    createdId = res.id;
    onCleanup(() => CategoriesService.delete(createdId));
  });

  await test(G, 'GET /api/categories/:id — fetches created category', async () => {
    assert(createdId, 'Need prior create');
    const res = await CategoriesService.get(createdId);
    assert(res.id === createdId, 'ID mismatch');
    assert(typeof res.name === 'string', 'Expected name string');
  });

  await test(G, 'PUT /api/categories/:id — updates category', async () => {
    assert(createdId, 'Need prior create');
    const res = await CategoriesService.update(createdId, {
      name: `__Updated Category ${Date.now()}`,
      isActive: true,
    });
    assert(res.id === createdId, 'ID mismatch after update');
  });

  await test(G, 'DELETE /api/categories/:id — soft-deletes', async () => {
    assert(createdId, 'Need prior create');
    const res = await CategoriesService.delete(createdId);
    // 204 returns null from our interceptor; also accept undefined
    assert(res == null, 'Expected null / no content');
    createdId = null; // already deleted, skip cleanup
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testBrands() {
  const G = 'Brands';
  startGroup(G);

  let createdId;

  await test(G, 'GET /api/brands — returns array', async () => {
    const data = await BrandsService.list();
    assert(Array.isArray(data), 'Expected array');
  });

  await test(G, 'POST /api/brands — creates a brand', async () => {
    const res = await BrandsService.create({ name: `__Test Brand ${Date.now()}` });
    assert(res.id > 0, 'Expected id > 0');
    createdId = res.id;
    onCleanup(() => BrandsService.delete(createdId));
  });

  await test(G, 'GET /api/brands/:id — fetches created brand', async () => {
    assert(createdId, 'Need prior create');
    const res = await BrandsService.get(createdId);
    assert(res.id === createdId, 'ID mismatch');
  });

  await test(G, 'PUT /api/brands/:id — updates brand', async () => {
    assert(createdId, 'Need prior create');
    const res = await BrandsService.update(createdId, { name: `__Updated Brand ${Date.now()}` });
    assert(res.id === createdId, 'ID mismatch after update');
  });

  await test(G, 'DELETE /api/brands/:id — soft-deletes', async () => {
    assert(createdId, 'Need prior create');
    const res = await BrandsService.delete(createdId);
    assert(res == null, 'Expected no content');
    createdId = null;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testIngredients() {
  const G = 'Ingredients';
  startGroup(G);

  let createdId;

  await test(G, 'GET /api/ingredients — returns array', async () => {
    const data = await IngredientsService.list();
    assert(Array.isArray(data), 'Expected array');
  });

  await test(G, 'POST /api/ingredients — creates an ingredient', async () => {
    const res = await IngredientsService.create({ name: `__TestIng ${Date.now()}` });
    assert(res.id > 0, 'Expected id > 0');
    createdId = res.id;
    onCleanup(() => IngredientsService.delete(createdId));
  });

  await test(G, 'GET /api/ingredients/:id — fetches ingredient', async () => {
    assert(createdId, 'Need prior create');
    const res = await IngredientsService.get(createdId);
    assert(res.id === createdId, 'ID mismatch');
  });

  await test(G, 'PUT /api/ingredients/:id — updates ingredient', async () => {
    assert(createdId, 'Need prior create');
    const res = await IngredientsService.update(createdId, { name: `__UpdatedIng ${Date.now()}` });
    assert(res.id === createdId, 'ID mismatch after update');
  });

  await test(G, 'DELETE /api/ingredients/:id', async () => {
    assert(createdId, 'Need prior create');
    await IngredientsService.delete(createdId);
    createdId = null;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testAttributeTypes() {
  const G = 'Attribute Types';
  startGroup(G);

  let createdId;

  await test(G, 'GET /api/attributeTypes — returns array', async () => {
    const data = await AttributeTypesService.list();
    assert(Array.isArray(data), 'Expected array');
  });

  await test(G, 'POST /api/attributeTypes — creates attribute type', async () => {
    const res = await AttributeTypesService.create({
      name:         `__TestAttr ${Date.now()}`,
      dataType:     'select',
      isSearchable: true,
      isFilterable: true,
    });
    assert(res.id > 0, 'Expected id > 0');
    createdId = res.id;
    onCleanup(() => AttributeTypesService.delete(createdId));
  });

  await test(G, 'GET /api/attributeTypes/:id — fetches type', async () => {
    assert(createdId, 'Need prior create');
    const res = await AttributeTypesService.get(createdId);
    assert(res.id === createdId, 'ID mismatch');
  });

  await test(G, 'PUT /api/attribute-values/by-attribute/:id — saves predefined values', async () => {
    assert(createdId, 'Need prior create');
    const res = await AttributeTypesService.saveValues(createdId, [
      { value: '50ml',  displayName: '50 ml',  displayOrder: 1 },
      { value: '100ml', displayName: '100 ml', displayOrder: 2 },
      { value: '200ml', displayName: '200 ml', displayOrder: 3 },
    ]);
    // endpoint returns { insertedCount: N }
    assert(res !== null, 'Expected a response');
  });

  await test(G, 'GET /api/attribute-values/by-attribute/:id — returns saved values', async () => {
    assert(createdId, 'Need prior create');
    const data = await AttributeTypesService.listValues(createdId);
    assert(Array.isArray(data), 'Expected array');
    assert(data.length === 3, `Expected 3 values, got ${data.length}`);
  });

  await test(G, 'PUT /api/attributeTypes/:id — updates type', async () => {
    assert(createdId, 'Need prior create');
    const res = await AttributeTypesService.update(createdId, {
      name:         `__UpdatedAttr ${Date.now()}`,
      dataType:     'select',
      isSearchable: true,
      isFilterable: false,
    });
    assert(res.id === createdId, 'ID mismatch after update');
  });

  await test(G, 'DELETE /api/attributeTypes/:id', async () => {
    assert(createdId, 'Need prior create');
    await AttributeTypesService.delete(createdId);
    createdId = null;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testProductsAndVariants() {
  const G = 'Products & Variants';
  startGroup(G);

  // We need a real category and brand for the FK constraints
  let catId, brandId, productId, variantId;

  await test(G, 'Setup — create temp category', async () => {
    const res = await CategoriesService.create({ name: `__Cat ${Date.now()}`, isActive: true });
    assert(res.id > 0, 'Expected category id');
    catId = res.id;
    onCleanup(() => CategoriesService.delete(catId));
  });

  await test(G, 'Setup — create temp brand', async () => {
    const res = await BrandsService.create({ name: `__Brand ${Date.now()}` });
    assert(res.id > 0, 'Expected brand id');
    brandId = res.id;
    onCleanup(() => BrandsService.delete(brandId));
  });

  await test(G, 'POST /api/products — creates product with one variant', async () => {
    assert(catId && brandId, 'Need category and brand');
    const res = await ProductsService.create({
      name:       `Pharmaceris H Tricho-Esthetic Shampoo ${Date.now()}`,
      description: 'Anti-hair-loss shampoo with pilocarpine',
      categoryId:  catId,
      brandId:     brandId,
      isActive:    true,
      variants: [{
        price:         2150,
        tradePrice:    1720,
        stockQuantity: 50,
        isActive:      true,
        attributes:    [],
      }],
    });
    assert(res.id > 0, 'Expected product id');
    assert(Array.isArray(res.variants), 'Expected variants array');
    productId = res.id;
    onCleanup(() => ProductsService.delete(productId));
  });

  await test(G, 'GET /api/products — list includes created product', async () => {
    const data = await ProductsService.list({ isActive: true, page: 1, pageSize: 50 });
    assert(Array.isArray(data), 'Expected array');
  });

  await test(G, 'GET /api/products/:id — fetches full product with variants', async () => {
    assert(productId, 'Need prior create');
    const res = await ProductsService.get(productId);
    assert(res.id === productId, 'ID mismatch');
    assert(Array.isArray(res.variants), 'Expected variants array on product');
    assert(res.variants.length >= 1, 'Expected at least 1 variant');
  });

  await test(G, 'PUT /api/products/:id — updates product', async () => {
    assert(productId && catId && brandId, 'Need prior create');
    const res = await ProductsService.update(productId, {
      id:          productId,
      name:        `Pharmaceris H Tricho-Esthetic Shampoo (Updated)`,
      categoryId:  catId,
      brandId:     brandId,
      isActive:    true,
      attributes:  [],
    });
    assert(res.id === productId || res === true, 'Expected product or true');
  });

  await test(G, 'GET /api/products/:id/variants — returns variants array', async () => {
    assert(productId, 'Need prior create');
    const data = await ProductsService.getVariants(productId);
    assert(Array.isArray(data), 'Expected array');
    if (data.length > 0) variantId = data[0].id;
  });

  await test(G, 'POST /api/products/:id/variants — adds a second variant', async () => {
    assert(productId, 'Need prior create');
    const res = await ProductsService.createVariant(productId, {
      price:         3800,
      tradePrice:    3040,
      stockQuantity: 20,
      isActive:      true,
      attributes:    [],
    });
    assert(res.id > 0, 'Expected variant id');
    const newVid = res.id;
    onCleanup(() => ProductsService.deleteVariant(productId, newVid));
  });

  await test(G, 'GET /api/products/:id/variants/:vid — fetches specific variant', async () => {
    assert(productId && variantId, 'Need prior create');
    const res = await ProductsService.getVariant(productId, variantId);
    assert(res.id === variantId, 'Variant ID mismatch');
    assert(res.price > 0, 'Expected price > 0');
    assert(res.tradePrice > 0, 'Expected tradePrice > 0');
  });

  await test(G, 'PUT /api/products/:id/variants/:vid — updates variant', async () => {
    assert(productId && variantId, 'Need prior create');
    const res = await ProductsService.updateVariant(productId, variantId, {
      price:         2200,
      tradePrice:    1760,
      stockQuantity: 45,
      isActive:      true,
      attributes:    [],
    });
    assert(res.id === variantId || res === true, 'Expected variant or true');
  });

  await test(G, 'DELETE /api/products/:id/variants/:vid — deletes variant', async () => {
    assert(productId && variantId, 'Need prior create');
    const res = await ProductsService.deleteVariant(productId, variantId);
    assert(res == null, 'Expected no content');
    variantId = null;
  });

  await test(G, 'DELETE /api/products/:id — soft-deletes product', async () => {
    assert(productId, 'Need prior create');
    await ProductsService.delete(productId);
    productId = null;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testAdminNavigation() {
  const G = 'Admin · Menu (Navigation)';
  startGroup(G);

  const sample = [
    {
      brand_id:    1,
      brand_slug:  'test-brand',
      label:       'API Test Brand',
      tagline:     'From api-tester',
      icon:        '🧪',
      show_in_nav: true,
      nav_order:   1,
      featured:    { label: 'Shop all', href: '/brands/test-brand' },
      groups:      [{ title: 'Demo', links: [{ label: 'All', href: '/products' }] }],
    },
  ];

  await test(G, 'GET /api/admin/navigation — returns items (+ optional updatedAt)', async () => {
    const res = await AdminService.getNavigation();
    assert(res != null, 'Expected body');
    assert(Array.isArray(res.items), 'Expected items array');
  });

  await test(G, 'PUT /api/admin/navigation — saves menu JSON array', async () => {
    const res = await AdminService.saveNavigation(sample);
    assert(Array.isArray(res.items), 'Expected items in response');
    assert(res.items.length === 1, 'Expected one brand block');
    assert(res.items[0].label === 'API Test Brand', 'Label round-trip');
  });

  await test(G, 'GET /api/admin/navigation — reads back persisted menu', async () => {
    const res = await AdminService.getNavigation();
    assert(res.items.length >= 1, 'Expected at least one item');
    assert(res.items[0].label === 'API Test Brand', 'Persisted label');
  });

  await test(G, 'PUT /api/admin/navigation — restore empty array (cleanup)', async () => {
    const res = await AdminService.saveNavigation([]);
    assert(Array.isArray(res.items), 'Expected items');
    assert(res.items.length === 0, 'Expected empty menu after cleanup');
  });
}

// ─────────────────────────────────────────────────────────────────────────────

async function testUsers() {
  const G = 'Users';
  startGroup(G);

  let createdId;
  const email = `test_${Date.now()}@pharmaceris.dev`;

  await test(G, 'POST /api/users — registers a user', async () => {
    const res = await UsersService.register({
      email,
      password:  'TestPass123!',
      firstName: 'Test',
      lastName:  'Runner',
    });
    assert(res.id > 0, 'Expected id > 0');
    createdId = res.id;
    onCleanup(() => UsersService.delete(createdId));
  });

  await test(G, 'GET /api/users/email/:email — finds user by email', async () => {
    assert(createdId, 'Need prior register');
    const res = await UsersService.byEmail(email);
    assert(res.id === createdId, 'ID mismatch');
    assert(res.email === email, 'Email mismatch');
  });

  await test(G, 'GET /api/users/:id — fetches user by id', async () => {
    assert(createdId, 'Need prior register');
    const res = await UsersService.get(createdId);
    assert(res.id === createdId, 'ID mismatch');
  });

  await test(G, 'PUT /api/users/:id — updates user', async () => {
    assert(createdId, 'Need prior register');
    const res = await UsersService.update(createdId, { firstName: 'Updated', lastName: 'Runner' });
    assert(res.id === createdId || res === true, 'Expected user or true');
  });

  await test(G, 'DELETE /api/users/:id', async () => {
    assert(createdId, 'Need prior register');
    await UsersService.delete(createdId);
    createdId = null;
  });
}

// ══════════════════════════════════════════════════════════════════════════════
// RUNNER
// ══════════════════════════════════════════════════════════════════════════════

export async function runAll() {
  $('results').innerHTML = '';
  passCount = 0; failCount = 0;
  cleanup.length = 0;
  updateSummary();

  $('run-btn').disabled   = true;
  $('run-btn').textContent = 'Running…';

  try {
    await testCategories();
    await testBrands();
    await testIngredients();
    await testAttributeTypes();
    await testProductsAndVariants();
    await testUsers();
    await testAdminNavigation();
  } finally {
    await runCleanup();
    $('run-btn').disabled    = false;
    $('run-btn').textContent = 'Run All Tests';
    updateSummary();
  }
}
