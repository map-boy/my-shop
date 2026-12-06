// Run: npx tsx --test tests/offers.test.ts
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
const { bestOffer, captureFriend, markOrdered, myInviteCode, friendCode } = await import('../src/shared/lib/offers');

const offers = {
  group: { enabled: true, minItems: 5, percent: 10 },
  repeat: { enabled: true, percent: 5 },
  referral: { enabled: true, percent: 7 },
};
beforeEach(() => mem.clear());

test('group offer needs the minimum number of items', () => {
  assert.equal(bestOffer(offers, 4), null);
  assert.deepEqual(bestOffer(offers, 5), { kind: 'group', percent: 10 });
});

test('invited first-time shopper gets the friend offer; own code is ignored', () => {
  const mine = myInviteCode();
  captureFriend('?f=' + mine);
  assert.equal(friendCode(), '');
  captureFriend('?f=kf-ab12');
  assert.equal(bestOffer(offers, 1)?.kind, 'friend');
  assert.equal(bestOffer(offers, 1)?.code, 'KF-AB12');
});

test('after ordering, friend offer is gone and repeat applies; best single offer wins', () => {
  captureFriend('?f=KF-AB12');
  markOrdered();
  assert.equal(bestOffer(offers, 1)?.kind, 'repeat');
  assert.equal(bestOffer(offers, 6)?.kind, 'group');
});

test('disabled offers never apply', () => {
  markOrdered();
  const off = { ...offers, repeat: { enabled: false, percent: 5 }, group: { ...offers.group, enabled: false } };
  assert.equal(bestOffer(off, 10), null);
});
