// Product recommendations, computed on the device. No server, no account:
// the shopper's history is a short list in localStorage and never leaves it.
//
// Score = content similarity (what the item is)
//       + personal affinity (what this shopper looked at, recency-weighted)
//       + popularity prior (sales, Bayesian-smoothed rating, featured/new)
//       + co-view (items this shopper opened in the same browsing session)
// then re-ranked with Maximal Marginal Relevance so a shelf never shows four
// near-copies of one item. With no history it falls back to popularity, so a
// first-time visitor still gets a sensible list (cold start).
import type { Product } from '@/shared/lib/types';

export type RecKind = 'view' | 'cart' | 'wa';
export interface RecEvent { id: string; k: RecKind; at: number }

const KEY = 'rec.events';
const MAX_EVENTS = 60;
const DAY = 864e5;
const HALF_LIFE_DAYS = 7;
const SESSION_GAP = 30 * 60 * 1000;
const KIND_WEIGHT: Record<RecKind, number> = { view: 1, wa: 3, cart: 4 };

/* -------------------------------------------------------------------------- */
/*  History                                                                    */
/* -------------------------------------------------------------------------- */

export function readEvents(): RecEvent[] {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(a)
      ? a.filter((e): e is RecEvent => e && typeof e.id === 'string' && typeof e.at === 'number' && e.k in KIND_WEIGHT)
      : [];
  } catch {
    return [];
  }
}

export function recordEvent(id: string, k: RecKind, now = Date.now()): void {
  if (!id) return;
  try {
    const ev = readEvents();
    // Re-opening the same page within a minute is one view, not several.
    const last = ev[ev.length - 1];
    if (last && last.id === id && last.k === k && now - last.at < 60_000) return;
    ev.push({ id, k, at: now });
    localStorage.setItem(KEY, JSON.stringify(ev.slice(-MAX_EVENTS)));
  } catch {
    /* storage blocked (private mode): recommendations fall back to popularity */
  }
}

/* -------------------------------------------------------------------------- */
/*  Features and similarity                                                    */
/* -------------------------------------------------------------------------- */

const STOP = new Set(['the', 'and', 'for', 'with', 'new', 'size', 'men', 'women', 'ladies', 'mens', 'womens']);

interface Feat { cat: string; sect: string; seller: string; tokens: Set<string>; logPrice: number }
const featCache = new WeakMap<Product, Feat>();

export function features(p: Product): Feat {
  let f = featCache.get(p);
  if (f) return f;
  const words = [...(p.tags ?? []), ...String(p.name ?? '').split(/[^\p{L}\p{N}]+/u)]
    .map((w) => w.toLowerCase().trim())
    .filter((w) => w.length > 2 && !STOP.has(w));
  f = {
    cat: p.categoryId || '',
    sect: p.sectionId || '',
    seller: (p.sellerId || '').toLowerCase(),
    tokens: new Set(words),
    logPrice: Math.log(Math.max(1, Number(p.price) || 1)),
  };
  featCache.set(p, f);
  return f;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** 0..1. Same category, shared words, similar price, same section and seller all count. */
export function similarity(a: Product, b: Product): number {
  const fa = features(a);
  const fb = features(b);
  const cat = fa.cat && fa.cat === fb.cat ? 1 : 0;
  const sect = fa.sect && fa.sect === fb.sect ? 1 : 0;
  const seller = fa.seller === fb.seller ? 1 : 0;
  const words = jaccard(fa.tokens, fb.tokens);
  // Gaussian on the log price ratio: about 0.6 at +-35%, about 0.1 at 2x.
  const d = fa.logPrice - fb.logPrice;
  const price = Math.exp(-(d * d) / (2 * 0.32 * 0.32));
  return 0.35 * cat + 0.25 * words + 0.2 * price + 0.1 * sect + 0.1 * seller;
}

/* -------------------------------------------------------------------------- */
/*  Popularity prior                                                           */
/* -------------------------------------------------------------------------- */

const PRIOR_RATING = 4;
const PRIOR_WEIGHT = 5;

/** 0..1. Sales on a log scale, rating shrunk toward 4/5 until it has enough reviews. */
export function popularity(p: Product, maxSold: number): number {
  const n = Math.max(0, p.reviewCount || 0);
  const bayes = ((p.rating || 0) * n + PRIOR_RATING * PRIOR_WEIGHT) / (n + PRIOR_WEIGHT) / 5;
  const sales = maxSold > 0 ? Math.log1p(Math.max(0, p.soldCount || 0)) / Math.log1p(maxSold) : 0;
  return 0.5 * sales + 0.3 * bayes + 0.1 * (p.featured || p.bestSeller ? 1 : 0) + 0.1 * (p.newArrival ? 1 : 0);
}

/* -------------------------------------------------------------------------- */
/*  Personal profile                                                           */
/* -------------------------------------------------------------------------- */

interface Profile {
  items: { p: Product; w: number }[];
  total: number;
  carted: Set<string>;
  recent: Set<string>;
  /** Co-view counts: product id -> ids seen in the same session. */
  coview: Map<string, Map<string, number>>;
}

function buildProfile(events: RecEvent[], byId: Map<string, Product>, now: number): Profile {
  const weight = new Map<string, number>();
  const carted = new Set<string>();
  const recent = new Set<string>();
  for (const e of events) {
    if (!byId.has(e.id)) continue;
    const age = Math.max(0, now - e.at) / DAY;
    const w = KIND_WEIGHT[e.k] * Math.pow(0.5, age / HALF_LIFE_DAYS);
    weight.set(e.id, (weight.get(e.id) ?? 0) + w);
    if (e.k === 'cart') carted.add(e.id);
    if (now - e.at < DAY) recent.add(e.id);
  }
  const items = [...weight].map(([id, w]) => ({ p: byId.get(id)!, w }));
  const total = items.reduce((s, x) => s + x.w, 0);

  const coview = new Map<string, Map<string, number>>();
  let session: string[] = [];
  let prev = 0;
  const flush = () => {
    const uniq = [...new Set(session)];
    for (const a of uniq) for (const b of uniq) {
      if (a === b) continue;
      const m = coview.get(a) ?? new Map<string, number>();
      m.set(b, (m.get(b) ?? 0) + 1);
      coview.set(a, m);
    }
    session = [];
  };
  for (const e of [...events].sort((x, y) => x.at - y.at)) {
    if (prev && e.at - prev > SESSION_GAP) flush();
    session.push(e.id);
    prev = e.at;
  }
  flush();

  return { items, total, carted, recent, coview };
}

function affinity(c: Product, prof: Profile): number {
  if (!prof.total) return 0;
  let s = 0;
  for (const { p, w } of prof.items) if (p.id !== c.id) s += w * similarity(p, c);
  return s / prof.total;
}

/* -------------------------------------------------------------------------- */
/*  Diversity                                                                  */
/* -------------------------------------------------------------------------- */

/** Maximal Marginal Relevance: lambda = 1 is pure score, lower trades score for variety. */
export function mmr(scored: { p: Product; s: number }[], k: number, lambda = 0.75): Product[] {
  const pool = [...scored].sort((a, b) => b.s - a.s).slice(0, Math.max(k * 6, 24));
  const out: Product[] = [];
  while (out.length < k && pool.length) {
    let best = 0;
    let bestVal = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const red = out.length ? Math.max(...out.map((o) => similarity(o, pool[i].p))) : 0;
      const val = lambda * pool[i].s - (1 - lambda) * red;
      if (val > bestVal) { bestVal = val; best = i; }
    }
    out.push(pool.splice(best, 1)[0].p);
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Public API                                                                 */
/* -------------------------------------------------------------------------- */

const buyable = (p: Product) => p.status === 'active' && !(p.trackStock && p.stock <= 0);

/** "You may also like" for one product page. */
export function relatedProducts(
  anchor: Product,
  all: Product[],
  k = 4,
  events: RecEvent[] = readEvents(),
  now = Date.now(),
): Product[] {
  const byId = new Map(all.map((p) => [p.id, p]));
  const prof = buildProfile(events, byId, now);
  const maxSold = Math.max(0, ...all.map((p) => p.soldCount || 0));
  const co = prof.coview.get(anchor.id);
  const coMax = co ? Math.max(...co.values()) : 0;
  const scored = all
    .filter((p) => p.id !== anchor.id && buyable(p))
    .map((p) => ({
      p,
      s:
        0.65 * similarity(anchor, p) +
        0.15 * affinity(p, prof) +
        0.15 * popularity(p, maxSold) +
        0.05 * (coMax ? (co!.get(p.id) ?? 0) / coMax : 0),
    }));
  return mmr(scored, k, 0.8);
}

/** "Picked for you" shelf. Popularity only until the shopper has some history. */
export function forYou(
  all: Product[],
  k = 8,
  events: RecEvent[] = readEvents(),
  now = Date.now(),
): Product[] {
  const byId = new Map(all.map((p) => [p.id, p]));
  const prof = buildProfile(events, byId, now);
  const maxSold = Math.max(0, ...all.map((p) => p.soldCount || 0));
  const scored = all
    .filter((p) => buyable(p) && !prof.carted.has(p.id))
    .map((p) => {
      let s = prof.total ? 0.7 * affinity(p, prof) + 0.3 * popularity(p, maxSold) : popularity(p, maxSold);
      // Already opened today: still useful, but show something new first.
      if (prof.recent.has(p.id)) s *= 0.6;
      return { p, s };
    });
  return mmr(scored, k, 0.7);
}

export const hasHistory = (): boolean => readEvents().length > 0;
