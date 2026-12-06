// Group-order, returning-customer and invite-a-friend offers.
// Works in WhatsApp-only mode (the offer is written into the pre-filled
// message, the owner confirms it in the chat) and in cart mode (applied at
// checkout as the best single offer next to a coupon). All state is on the
// device: no account needed.
import type { StoreSettings } from '@/shared/lib/types';

const ORDERED_KEY = 'offers.ordered';
const MY_CODE_KEY = 'offers.myCode';
const FRIEND_KEY = 'offers.friend';
const FRIEND_TTL = 30 * 864e5;

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } };

/** Set when the shopper places an order or opens an order chat. */
export const markOrdered = () => put(ORDERED_KEY, String(Date.now()));
export const isReturning = () => !!get(ORDERED_KEY);

/** Short code a shopper shares with friends, e.g. KF-7Q4M. Made once per device. */
export function myInviteCode(): string {
  let c = get(MY_CODE_KEY);
  if (!c) {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    c = 'KF-' + Array.from({ length: 4 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
    put(MY_CODE_KEY, c);
  }
  return c;
}

/** Remembers ?f=CODE from an invite link for 30 days. Own code is ignored. */
export function captureFriend(search: string): void {
  const raw = new URLSearchParams(search).get('f');
  if (!raw) return;
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
  if (code && code !== get(MY_CODE_KEY)) put(FRIEND_KEY, JSON.stringify({ code, at: Date.now() }));
}

export function friendCode(): string {
  try {
    const v = JSON.parse(get(FRIEND_KEY) ?? 'null') as { code: string; at: number } | null;
    return v && Date.now() - v.at < FRIEND_TTL ? v.code : '';
  } catch { return ''; }
}

export interface OfferHit { kind: 'group' | 'repeat' | 'friend'; percent: number; code?: string }

/** Offers that apply right now, best first. `qty` is the number of items in the order. */
export function applicableOffers(o: StoreSettings['offers'] | undefined, qty: number): OfferHit[] {
  if (!o) return [];
  const out: OfferHit[] = [];
  if (o.group.enabled && o.group.percent > 0 && qty >= Math.max(2, o.group.minItems)) out.push({ kind: 'group', percent: o.group.percent });
  if (o.repeat.enabled && o.repeat.percent > 0 && isReturning()) out.push({ kind: 'repeat', percent: o.repeat.percent });
  const f = friendCode();
  if (o.referral.enabled && o.referral.percent > 0 && f && !isReturning()) out.push({ kind: 'friend', percent: o.referral.percent, code: f });
  return out.sort((a, b) => b.percent - a.percent);
}

/** Offers do not stack: the single best one counts. */
export const bestOffer = (o: StoreSettings['offers'] | undefined, qty: number): OfferHit | null =>
  applicableOffers(o, qty)[0] ?? null;
