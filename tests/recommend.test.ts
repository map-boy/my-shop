// Run: npx tsx --test tests/recommend.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forYou, relatedProducts, similarity, popularity } from '../src/shared/lib/recommend';
import type { Product } from '../src/shared/lib/types';

let n = 0;
const P = (o: Partial<Product>): Product => ({
  id: 'p' + ++n, name: '', slug: '', sku: '', description: '', shortDescription: '', price: 10000,
  compareAtPrice: 0, cost: 0, images: [], categoryId: 'tops', categoryName: '', sellerId: '', sellerName: '',
  tags: [], options: [], stock: 10, trackStock: true, status: 'active', featured: false, bestSeller: false,
  newArrival: false, rating: 0, reviewCount: 0, soldCount: 0, order: 0, createdAt: 0, updatedAt: 0, ...o,
});

const tee = P({ id: 'tee', name: 'Black cotton tee', tags: ['cotton', 'tee'], price: 8000 });
const tee2 = P({ id: 'tee2', name: 'White cotton tee', tags: ['cotton', 'tee'], price: 8500 });
const tee3 = P({ id: 'tee3', name: 'Grey cotton tee', tags: ['cotton', 'tee'], price: 8200 });
const shirt = P({ id: 'shirt', name: 'Linen shirt', tags: ['linen'], price: 15000 });
const dress = P({ id: 'dress', name: 'Kitenge dress', tags: ['kitenge', 'dress'], categoryId: 'dresses', price: 30000 });
const dress2 = P({ id: 'dress2', name: 'Kitenge maxi dress', tags: ['kitenge', 'dress'], categoryId: 'dresses', price: 32000 });
const gown = P({ id: 'gown', name: 'Evening gown', categoryId: 'dresses', price: 90000, soldCount: 50, rating: 5, reviewCount: 40 });
const sold = P({ id: 'sold', name: 'Black cotton tee v2', tags: ['cotton', 'tee'], price: 8000, stock: 0 });
const draft = P({ id: 'draft', name: 'Black cotton tee v3', tags: ['cotton', 'tee'], status: 'draft' });
const all = [tee, tee2, tee3, shirt, dress, dress2, gown, sold, draft];
const NOW = 1_800_000_000_000;

test('similar items score higher than unrelated ones', () => {
  assert.ok(similarity(tee, tee2) > similarity(tee, shirt));
  assert.ok(similarity(tee, shirt) > similarity(tee, dress));
  assert.ok(similarity(dress, dress2) > similarity(dress, gown));
});

test('related never returns the anchor, sold-out or draft items', () => {
  const r = relatedProducts(tee, all, 8, [], NOW).map((p) => p.id);
  assert.ok(!r.includes('tee') && !r.includes('sold') && !r.includes('draft'));
  assert.equal(r[0], 'tee3'); // closest price among the cotton tees
});

test('MMR keeps variety: the top 3 for a tee are not all tees', () => {
  const r = relatedProducts(tee, all, 3, [], NOW).map((p) => p.id);
  assert.ok(r.some((id) => !id.startsWith('tee')), r.join(','));
});

test('cold start falls back to popularity', () => {
  assert.equal(forYou(all, 1, [], NOW)[0].id, 'gown');
  assert.ok(popularity(gown, 50) > popularity(tee, 50));
});

test('a shopper who browses kitenge dresses gets dresses first', () => {
  const ev = [
    { id: 'dress', k: 'view' as const, at: NOW - 3600e3 },
    { id: 'dress', k: 'wa' as const, at: NOW - 3500e3 },
  ];
  const r = forYou(all, 3, ev, NOW).map((p) => p.id);
  assert.equal(r[0], 'dress2');
});

test('carted items are excluded and old history decays', () => {
  const ev = [
    { id: 'tee', k: 'cart' as const, at: NOW - 60 * 864e5 },
    { id: 'dress', k: 'view' as const, at: NOW - 864e5 },
  ];
  const r = forYou(all, 4, ev, NOW).map((p) => p.id);
  assert.ok(!r.includes('tee'));
  assert.equal(r[0], 'dress2');
});
