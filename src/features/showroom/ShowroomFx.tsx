import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Link } from 'react-router-dom';
import { useStore } from '@/app/context/StoreContext';
import { useCart } from '@/app/context/CartContext';
import type { Product } from '@/shared/lib/types';

const NX = 12, NY = 16, BASE = 400, RAIL = 40, GAP = 46;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Spring-mass sheet: each point is pulled back to its photo position, neighbours keep their spacing, wind + pointer push it. */
class Cloth {
  geo = new THREE.BufferGeometry();
  geoB = new THREE.BufferGeometry();
  pos: Float32Array; prev: Float32Array; rest: Float32Array; col: Float32Array; kk: Float32Array;
  posAttr: THREE.BufferAttribute; colAttr: THREE.BufferAttribute;
  constructor(public w: number, public h: number) {
    const n = NX * NY;
    this.pos = new Float32Array(n * 3); this.rest = new Float32Array(n * 3); this.prev = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3).fill(1); this.kk = new Float32Array(n);
    const uv = new Float32Array(n * 2), uvB = new Float32Array(n * 2); const idx: number[] = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * NX + i, u = i / (NX - 1), t = j / (NY - 1);
      this.rest[a * 3] = (u - 0.5) * w; this.rest[a * 3 + 1] = -t * h;
      uv[a * 2] = u; uv[a * 2 + 1] = 1 - t; uvB[a * 2] = 1 - u; uvB[a * 2 + 1] = 1 - t;
      this.kk[a] = 0.012 + 0.1 * (1 - t) * (1 - t);
      if (i < NX - 1 && j < NY - 1) idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1);
    }
    this.pos.set(this.rest); this.prev.set(this.rest);
    this.posAttr = new THREE.BufferAttribute(this.pos, 3); this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.col, 3); this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr); this.geo.setAttribute('color', this.colAttr);
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    this.geoB.setAttribute('position', this.posAttr); this.geoB.setAttribute('color', this.colAttr);
    this.geoB.setAttribute('uv', new THREE.BufferAttribute(uvB, 2)); this.geoB.setIndex(idx);
  }
  private con(a: number, b: number, L: number, pin: boolean) {
    const p = this.pos, ax = a * 3, bx = b * 3;
    const dx = p[bx] - p[ax], dy = p[bx + 1] - p[ax + 1], d = Math.hypot(dx, dy) || 1e-4, k = (d - L) / d;
    const pa = pin && a < NX, pb = pin && b < NX;
    const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5;
    p[ax] += dx * k * wa; p[ax + 1] += dy * k * wa; p[bx] -= dx * k * wb; p[bx + 1] -= dy * k * wb;
  }
  step(time: number, sv: number, ptr: { x: number; y: number } | null, pin: boolean, amp: number) {
    const p = this.pos, q = this.prev, r = this.rest, kk = this.kk;
    for (let j = 0; j < NY; j++) {
      const t = j / (NY - 1);
      for (let i = 0; i < NX; i++) {
        const a = j * NX + i, ix = a * 3, iy = ix + 1;
        if (pin && j === 0) { p[ix] = q[ix] = r[ix]; p[iy] = q[iy] = r[iy]; continue; }
        const x = p[ix], y = p[iy];
        const vx = (x - q[ix]) * 0.94, vy = (y - q[iy]) * 0.94;
        q[ix] = x; q[iy] = y;
        let ax = (r[ix] - x) * kk[a], ay = (r[iy] - y) * kk[a];
        const g = Math.sin(time * 1.4 + i * 0.35 + j * 0.22) + 0.6 * Math.sin(time * 0.55 + j * 0.15);
        ax += g * amp * (0.04 + 0.22 * t);
        ay += Math.sin(time * 1.9 + i * 0.5) * amp * 0.05 * t;
        ax -= clamp(sv, -40, 40) * 0.02 * (0.25 + t);
        if (ptr) {
          const dx = x - ptr.x, dy = y - ptr.y, d = Math.hypot(dx, dy);
          if (d < 110 && d > 0.01) { const f = 1 - d / 110; ax += (dx / d) * f * f * 2.2; ay += (dy / d) * f * f * 2.2; }
        }
        p[ix] = x + vx + ax; p[iy] = y + vy + ay;
      }
    }
    const Lx = this.w / (NX - 1), Ly = this.h / (NY - 1);
    for (let it = 0; it < 2; it++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * NX + i;
      if (i < NX - 1) this.con(a, a + 1, Lx, pin);
      if (j < NY - 1) this.con(a, a + NX, Ly, pin);
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * NX + i, b = i < NX - 1 ? a + 1 : a - 1, sg = i < NX - 1 ? 1 : -1;
      const dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1];
      const s = clamp(1 + clamp((Math.hypot(dx, dy) / Lx - 1) * 2.5, -0.22, 0.1) + clamp(((dy * sg) / Lx) * 0.5, -0.18, 0.18), 0.7, 1.15);
      this.col[a * 3] = this.col[a * 3 + 1] = this.col[a * 3 + 2] = s;
    }
    this.posAttr.needsUpdate = true; this.colAttr.needsUpdate = true;
  }
}

interface Item {
  p: Product; hasBack: boolean; w: number; hh: number; cloth: Cloth;
  outer: THREE.Group; inner: THREE.Group; hang: THREE.Mesh; mats: THREE.MeshBasicMaterial[]; texs: THREE.Texture[];
  s: number; flip: number; drop: number; op: number; phase: number; cx: number;
}

const loadTex = (u: string) => new Promise<THREE.Texture>((res, rej) => {
  const tl = new THREE.TextureLoader().setCrossOrigin('anonymous');
  tl.load(u, res, undefined, () => tl.load('/api/img?u=' + encodeURIComponent(u), res, undefined, rej));
});

function hangerTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d')!; g.strokeStyle = '#161616'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(128, 70); g.lineTo(128, 52); g.arc(138, 40, 11, Math.PI * 0.85, Math.PI * 2.05); g.stroke();
  g.beginPath(); g.moveTo(20, 114); g.lineTo(128, 70); g.lineTo(236, 114); g.closePath(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export default function ShowroomFx() {
  const { liveProducts: shopProducts, money } = useStore();
  const { add } = useCart();
  const [localList, setLocalList] = useState<Product[] | null>(null);
  const [tab, setTab] = useState('Store');
  const [sel, setSel] = useState<Product | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [floaty, setFloaty] = useState(false);
  const [size, setSize] = useState('');
  const [added, setAdded] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const selRef = useRef<string | null>(null);
  const flipRef = useRef(false);
  const floatRef = useRef(false);
  const api = useRef<{ pick: (id: string | null) => void } | null>(null);
  floatRef.current = floaty;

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
  const list = useMemo(() => all.filter((p) => (tab === 'Store' || p.categoryName === tab) && p.images?.[0]), [all, tab]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    selRef.current = null; flipRef.current = false; setSel(null); setFlipped(false);
    let W = el.clientWidth, H = el.clientHeight, dead = false;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio)); r.setSize(W, H); r.setClearColor(0x000000, 0);
    el.appendChild(r.domElement);
    const cv = r.domElement; cv.style.touchAction = 'pan-y';
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(0, W, H, 0, -2000, 2000);
    const hangTex = hangerTexture();
    const items: (Item | null)[] = list.map(() => null);

    list.forEach((p, idx) => {
      loadTex(p.images[0]).then(async (tf) => {
        let tb: THREE.Texture | null = null;
        if (p.images[1]) { try { tb = await loadTex(p.images[1]); } catch { tb = null; } }
        if (dead) { tf.dispose(); tb?.dispose(); return; }
        const im = tf.image as HTMLImageElement;
        const w = BASE * (im.width / im.height);
        tf.colorSpace = THREE.SRGBColorSpace; tf.anisotropy = 4;
        if (tb) { tb.colorSpace = THREE.SRGBColorSpace; tb.anisotropy = 4; }
        const cloth = new Cloth(w, BASE);
        const mk = (t: THREE.Texture, side: THREE.Side) => new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, alphaTest: 0.02, side, depthWrite: false });
        const mF = mk(tf, THREE.FrontSide), mB = mk(tb || tf, THREE.BackSide);
        const front = new THREE.Mesh(cloth.geo, mF), back = new THREE.Mesh(cloth.geoB, mB);
        front.frustumCulled = false; back.frustumCulled = false;
        const inner = new THREE.Group(); inner.add(front, back);
        const hw = Math.min(w * 0.62, 230), hh = hw / 2;
        const hmat = new THREE.MeshBasicMaterial({ map: hangTex, transparent: true, depthWrite: false });
        const hang = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), hmat);
        hang.position.set(0, -0.27 * hh, 3); hang.renderOrder = 5;
        const outer = new THREE.Group(); outer.add(inner, hang); scene.add(outer);
        const tex = [tf]; if (tb) tex.push(tb);
        items[idx] = { p, hasBack: !!tb, w, hh, cloth, outer, inner, hang, mats: [mF, mB], texs: tex, s: 0.7, flip: 0, drop: -0.66 * hh + 2, op: 1, phase: idx * 1.7, cx: 0 };
      }).catch(() => {});
    });

    let scroll = 0, target = 0, prevScroll = 0, inited = false, minS = 0, maxS = 0;
    let ptr: { x: number; y: number } | null = null;
    let down = false, moved = 0, lastX = 0, acc = 0, simT = 0, last = performance.now(), raf = 0;
    const loaded = () => items.filter((x): x is Item => !!x);
    const world = (e: PointerEvent | MouseEvent) => { const b = cv.getBoundingClientRect(); return { x: scroll + (e.clientX - b.left), y: H - (e.clientY - b.top) }; };
    const sBaseOf = () => clamp(H * 0.46, 200, 460) / BASE;

    const select = (it: Item | null) => {
      if (!it) { selRef.current = null; flipRef.current = false; setSel(null); setFlipped(false); return; }
      if (selRef.current === it.p.id) { if (it.hasBack) { flipRef.current = !flipRef.current; setFlipped(flipRef.current); } return; }
      selRef.current = it.p.id; flipRef.current = false; setFlipped(false); setAdded(false);
      setSize(it.p.options?.[0]?.values?.[0] ?? ''); setSel(it.p);
      target = clamp(it.cx - W / 2, minS, maxS);
    };
    api.current = { pick: (id) => { const it = loaded().find((x) => x.p.id === id) || null; select(it); } };

    const onDown = (e: PointerEvent) => { down = true; moved = 0; lastX = e.clientX; cv.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      ptr = world(e);
      if (down) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); target = clamp(target - dx, minS, maxS); }
    };
    const onUp = (e: PointerEvent) => {
      down = false; if (moved >= 6) return;
      const w = world(e); let hit: Item | null = null;
      for (const it of loaded()) {
        const hw = (it.w * it.s) / 2, y0 = it.outer.position.y;
        if (Math.abs(w.x - it.cx) < hw && w.y < y0 + 10 && w.y > y0 - (BASE + it.hh) * it.s) hit = it;
      }
      select(hit);
    };
    const onLeave = () => { ptr = null; };
    const onWheel = (e: WheelEvent) => { target = clamp(target + e.deltaY * 0.8 + e.deltaX, minS, maxS); };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp); cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('wheel', onWheel, { passive: true });

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now(); acc += Math.min(0.05, (now - last) / 1000); last = now;
      const sBase = sBaseOf(), ls = loaded(), railY = H - RAIL - 2;
      let x = 0;
      for (const it of ls) { it.cx = x + (it.w * sBase) / 2; x += it.w * sBase + GAP; }
      if (ls.length) { minS = ls[0].cx - W / 2; maxS = ls[ls.length - 1].cx - W / 2; }
      if (!inited && ls.length) { scroll = target = prevScroll = minS; inited = true; }
      target = clamp(target, minS, Math.max(minS, maxS));
      scroll += (target - scroll) * 0.14;
      const sv = scroll - prevScroll; prevScroll = scroll;
      const fl = floatRef.current, sid = selRef.current;
      for (const it of ls) {
        const selected = sid === it.p.id;
        it.s += ((sBase * (selected ? 1.3 : sid ? 0.88 : 1)) - it.s) * 0.14;
        const bob = fl ? Math.sin(simT * 1.1 + it.phase) * 10 : 0;
        it.outer.position.set(it.cx, railY + bob, 0);
        it.outer.scale.setScalar(it.s);
        it.outer.rotation.z = Math.sin(simT * 0.8 + it.phase) * (fl ? 0.04 : 0.025);
        it.hang.visible = !fl;
        const dropT = fl ? -0.25 * BASE : -0.66 * it.hh + 2;
        it.drop += (dropT - it.drop) * 0.1; it.inner.position.y = it.drop;
        const flipT = selected && flipRef.current ? Math.PI : 0;
        it.flip += (flipT - it.flip) * 0.14; it.inner.rotation.y = it.flip;
        it.op += ((sid && !selected ? 0.6 : 1) - it.op) * 0.15;
        it.mats[0].opacity = it.op; it.mats[1].opacity = it.op;
      }
      while (acc >= 1 / 60) {
        acc -= 1 / 60; simT += 1 / 60;
        for (const it of ls) {
          const pl = ptr ? { x: (ptr.x - it.outer.position.x) / it.s, y: (ptr.y - it.outer.position.y - it.drop * it.s) / it.s } : null;
          it.cloth.step(simT, sv, pl, !fl, fl ? 1.3 : 1);
        }
      }
      cam.left = scroll; cam.right = scroll + W; cam.top = H; cam.bottom = 0; cam.updateProjectionMatrix();
      r.render(scene, cam);
    };
    loop();

    const ro = new ResizeObserver(() => { W = el.clientWidth; H = el.clientHeight; r.setSize(W, H); });
    ro.observe(el);
    return () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointerleave', onLeave); cv.removeEventListener('wheel', onWheel);
      for (const it of loaded()) { it.cloth.geo.dispose(); it.cloth.geoB.dispose(); it.mats.forEach((m) => m.dispose()); it.texs.forEach((t) => t.dispose()); }
      hangTex.dispose(); r.dispose(); if (cv.parentNode === el) el.removeChild(cv);
    };
  }, [list]);

  const sizes = sel?.options?.[0]?.values ?? [];
  const soldOut = !!sel && sel.trackStock && sel.stock <= 0;
  const hasBack = !!sel?.images?.[1];

  return (
    <div className="relative w-full select-none overflow-hidden" style={{ height: '82vh', background: 'linear-gradient(#f6f6f4 0 64%, #dcdcd8 64%)' }}>
      <div className="absolute inset-x-0 h-[4px] rounded bg-neutral-800 shadow" style={{ top: RAIL }} />
      <div ref={host} className="absolute inset-0" />
      <Link to="/" className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow">Back</Link>
      <button onClick={() => setFloaty((v) => !v)} className="absolute right-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow">
        {floaty ? 'Hang on rail' : 'Float'}
      </button>
      {!sel && <div className="pointer-events-none absolute bottom-16 left-0 right-0 text-center text-xs text-black/50">Drag or scroll to walk. Move over a garment to push it. Tap to open, tap again to turn.</div>}
      {sel && (
        <div className="absolute bottom-16 right-3 z-10 w-64 rounded-2xl bg-white p-4 shadow-xl">
          <button className="absolute right-3 top-2 text-sm" onClick={() => api.current?.pick(null)}>x</button>
          <div className="text-[11px] text-black/50">{sel.categoryName}</div>
          <div className="text-sm font-semibold">{sel.name}</div>
          <div className="mb-2 text-sm">{money(sel.price)}</div>
          {hasBack && <button onClick={() => api.current?.pick(sel.id)} className="mb-2 text-xs underline">{flipped ? 'Show front' : 'Show back'}</button>}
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
          <button key={t} onClick={() => setTab(t)}
            className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ' + (t === tab ? 'bg-black text-white' : 'text-black')}>{t}</button>
        ))}
      </div>
    </div>
  );
}