import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '@/app/context/StoreContext';
import { useCart } from '@/app/context/CartContext';
import type { Product } from '@/shared/lib/types';

const FULL = 'min(56vh, 520px)', SMALL = 'min(34vh, 320px)';

export default function Showroom2D() {
  const { liveProducts: shopProducts, money } = useStore();
  const { add } = useCart();
  const [localList, setLocalList] = useState<Product[] | null>(null);
  const [tab, setTab] = useState('Store');
  const [selId, setSelId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [size, setSize] = useState('');
  const [added, setAdded] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!/[?&]local=1/.test(location.search)) return;
    fetch('/showroom/manifest.json').then((r) => r.json()).then((m: any[]) =>
      setLocalList(m.map((x, i) => ({ id: 'local' + i, name: x.name, slug: 'local' + i, price: x.price || 0,
        images: x.back ? [x.image, x.back] : [x.image], categoryName: x.category,
        options: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'] }], stock: 0, trackStock: false,
        sellerId: '', sellerName: '', status: 'active' }) as unknown as Product))).catch(() => {});
  }, []);

  const all = localList ?? shopProducts;
  const tabs = useMemo(() => ['Store', ...Array.from(new Set(all.map((p) => p.categoryName).filter(Boolean)))], [all]);
  const items = useMemo(() => all.filter((p) => (tab === 'Store' || p.categoryName === tab) && p.images?.[0]), [all, tab]);
  const sel = items.find((p) => p.id === selId) || null;
  const sizes = sel?.options?.[0]?.values ?? [];
  const soldOut = !!sel && sel.trackStock && sel.stock <= 0;

  useEffect(() => {
    const el = scroller.current; if (!el) return;
    const w = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; } };
    el.addEventListener('wheel', w, { passive: true }); return () => el.removeEventListener('wheel', w);
  }, []);

  const choose = (p: Product, node: HTMLElement) => {
    if (p.id === selId) { setFlipped((v) => !v); return; }
    setSelId(p.id); setFlipped(false); setAdded(false); setSize(p.options?.[0]?.values?.[0] ?? '');
    node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  return (
    <div className="relative w-full select-none" style={{ height: '82vh', background: 'linear-gradient(#f6f6f4 0 62%, #dcdcd8 62%)' }}>
      <Link to="/" className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow">Back</Link>
      <div ref={scroller} className="absolute inset-x-0 top-[9%] overflow-x-auto overflow-y-hidden pb-4" style={{ scrollbarWidth: 'none' }}>
        <div className="relative flex w-max items-start gap-10 px-[40vw]" style={{ minHeight: '66vh' }}>
          <div className="absolute left-0 right-0 top-0 h-[5px] rounded bg-neutral-800 shadow" />
          {items.map((p) => {
            const on = p.id === selId, back = p.images?.[1];
            return (
              <button key={p.id} onClick={(e) => choose(p, e.currentTarget)} className="relative flex flex-col items-center pt-0 outline-none">
                <div className="h-4 w-px bg-neutral-700" />
                <div style={{ height: on ? FULL : SMALL, aspectRatio: '0.8', perspective: 1200, transition: 'height .45s ease, opacity .3s', opacity: selId && !on ? 0.55 : 1 }}>
                  <div style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d', transition: 'transform .6s', transform: on && flipped ? 'rotateY(180deg)' : 'none', filter: 'drop-shadow(0 14px 10px rgba(0,0,0,.25))' }}>
                    <img src={p.images[0]} alt={p.name} draggable={false} className="absolute inset-0 h-full w-full object-contain object-top" style={{ backfaceVisibility: 'hidden' }} />
                    {back && <img src={back} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain object-top" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} />}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      {!sel && <div className="pointer-events-none absolute bottom-16 left-0 right-0 text-center text-xs text-black/50">Scroll or swipe to walk. Tap a garment. Tap again to turn it.</div>}
      {sel && (
        <div className="absolute bottom-16 right-3 z-10 w-64 rounded-2xl bg-white p-4 shadow-xl">
          <button className="absolute right-3 top-2 text-sm" onClick={() => setSelId(null)}>x</button>
          <div className="text-[11px] text-black/50">{sel.categoryName}</div>
          <div className="text-sm font-semibold">{sel.name}</div>
          <div className="mb-2 text-sm">{money(sel.price)}</div>
          {sel.images?.[1] && <button onClick={() => setFlipped((v) => !v)} className="mb-2 text-xs underline">{flipped ? 'Show front' : 'Show back'}</button>}
          {sizes.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {sizes.map((s) => (
                <button key={s} onClick={() => setSize(s)} className={'rounded border px-2 py-1 text-xs ' + (s === size ? 'bg-black text-white' : '')}>{s}</button>
              ))}
            </div>
          )}
          <button disabled={soldOut} onClick={() => { add(sel, 1, size); setAdded(true); }}
            className={'w-full rounded-xl py-2 text-sm font-semibold text-white ' + (added ? 'bg-green-600' : 'bg-black') + (soldOut ? ' opacity-40' : '')}>
            {soldOut ? 'Sold out' : added ? 'Added to cart' : 'Add to cart'}
          </button>
          {!sel.id.startsWith('local') && <Link to={`/product/${sel.slug || sel.id}`} className="mt-2 block text-center text-xs underline">Details</Link>}
        </div>
      )}
      <div className="absolute bottom-3 left-1/2 z-10 flex max-w-[92%] -translate-x-1/2 gap-1 overflow-x-auto rounded-full bg-white/95 p-1 shadow">
        {tabs.map((t) => (
          <button key={t} onClick={() => { setTab(t); setSelId(null); }}
            className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ' + (t === tab ? 'bg-black text-white' : 'text-black')}>{t}</button>
        ))}
      </div>
    </div>
  );
}