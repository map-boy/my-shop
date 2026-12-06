import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Link } from 'react-router-dom';
import { useStore } from '@/app/context/StoreContext';
import { useCart } from '@/app/context/CartContext';
import type { Product } from '@/shared/lib/types';

const GAP = 1.1, H = 1.15, RAIL_Y = 2.15;
const src = (u: string) => (/firebasestorage|googleapis/.test(u) ? `/api/img?u=${encodeURIComponent(u)}` : u);

export default function ShowroomPage() {
  const { liveProducts: shopProducts, money } = useStore();
  const { add } = useCart();
  const [tab, setTab] = useState('Store');
  const [sel, setSel] = useState<Product | null>(null);
  const [size, setSize] = useState('');
  const [added, setAdded] = useState(false);
  const [localList, setLocalList] = useState<Product[] | null>(null);
  const liveProducts = localList ?? shopProducts;
  useEffect(() => { if (!/[?&]local=1/.test(location.search)) return; fetch('/showroom/manifest.json').then((r) => r.json()).then((m: any[]) => setLocalList(m.map((x, i) => ({ id: 'local' + i, name: x.name, slug: 'local' + i, price: x.price || 0, images: [x.image], model3d: x.glb, categoryName: x.category, options: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'] }], stock: 0, trackStock: false, sellerId: '', sellerName: '', status: 'active' }) as unknown as Product))).catch(() => {}); }, []);
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ clear: () => void } | null>(null);

  const tabs = useMemo(
    () => ['Store', ...Array.from(new Set(liveProducts.map((p) => p.categoryName).filter(Boolean)))],
    [liveProducts],
  );
  const items = useMemo(
    () => liveProducts.filter((p) => tab === 'Store' || p.categoryName === tab),
    [liveProducts, tab],
  );
  const missing = items.filter((p) => !p.model3d).length;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    setSel(null);
    const W = () => el.clientWidth, Hh = () => el.clientHeight;
    const r = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio));
    r.setSize(W(), Hh());
    el.appendChild(r.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeeeeec);
    const cam = new THREE.PerspectiveCamera(45, W() / Hh(), 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.1));
    const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 4, 3); scene.add(dl);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 12), new THREE.MeshStandardMaterial({ color: 0xdadad6, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 6), new THREE.MeshStandardMaterial({ color: 0xf6f6f4 }));
    wall.position.set(0, 3, -1.2); scene.add(wall);
    const len = Math.max(items.length, 1) * GAP + 2;
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len, 12), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.3 }));
    rail.rotation.z = Math.PI / 2; rail.position.set(((items.length - 1) * GAP) / 2, RAIL_Y, 0); scene.add(rail);

    const flip = new URLSearchParams(location.search).get('flip') === '1';
    const loader = new GLTFLoader();
    const groups: THREE.Group[] = [];
    let dead = false;

    items.forEach((p, i) => {
      const g = new THREE.Group(); g.position.set(i * GAP, RAIL_Y, 0); g.userData.i = i; scene.add(g); groups.push(g);
      const place = (o: THREE.Object3D, fl: boolean) => {
        o.traverse((m) => {
          const mm = m as THREE.Mesh;
          if (mm.isMesh) (Array.isArray(mm.material) ? mm.material : [mm.material]).forEach((x) => { x.side = THREE.DoubleSide; });
        });
        const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
        const wrap = new THREE.Group(); wrap.add(o);
        o.scale.multiplyScalar(H / (s.y || 1)); if (fl) o.scale.y *= -1;
        const b = new THREE.Box3().setFromObject(wrap), c = b.getCenter(new THREE.Vector3());
        o.position.set(-c.x, -(b.max.y + 0.08), -c.z);
        g.add(wrap);
      };
      if (p.model3d) {
        loader.loadAsync(src(p.model3d)).then((gl) => { if (!dead) place(gl.scene, flip); }).catch(() => {});
      } else if (p.images?.[0]) {
        new THREE.TextureLoader().setCrossOrigin('anonymous').load(src(p.images[0]), (t) => {
          if (dead) return;
          t.colorSpace = THREE.SRGBColorSpace;
          place(new THREE.Mesh(new THREE.PlaneGeometry(0.8, H * 0.95), new THREE.MeshBasicMaterial({ map: t, transparent: true })), false);
        });
      }
    });

    let selI = -1, tx = 0, camX = 0, camZ = 4.2, tz = 4.2;
    const maxX = Math.max(0, (items.length - 1) * GAP);
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
    let down = false, moved = 0, lastX = 0;
    const cv = r.domElement;
    cv.style.touchAction = 'none';
    const pick = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(mouse, cam);
      const hit = ray.intersectObjects(groups, true)[0];
      let o: THREE.Object3D | null = hit ? hit.object : null;
      while (o && o.userData.i === undefined) o = o.parent;
      if (o) { selI = o.userData.i; tx = selI * GAP; tz = 2.3; setSel(items[selI]); setSize(items[selI].options?.[0]?.values?.[0] ?? ''); setAdded(false); }
      else { selI = -1; tz = 4.2; setSel(null); }
    };
    const onDown = (e: PointerEvent) => { down = true; moved = 0; lastX = e.clientX; cv.setPointerCapture(e.pointerId); };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
      if (selI >= 0) groups[selI].rotation.y += dx * 0.01;
      else tx = Math.max(0, Math.min(maxX, tx - dx * 0.008));
    };
    const onUp = (e: PointerEvent) => { down = false; if (moved < 5) pick(e); };
    const onWheel = (e: WheelEvent) => { if (selI < 0) tx = Math.max(0, Math.min(maxX, tx + e.deltaY * 0.003)); };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp); cv.addEventListener('wheel', onWheel, { passive: true });
    api.current = { clear: () => { selI = -1; tz = 4.2; } };

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      camX += (tx - camX) * 0.08; camZ += (tz - camZ) * 0.08;
      cam.position.set(camX, 1.45, camZ); cam.lookAt(camX, 1.3, 0);
      if (selI >= 0 && !down) groups[selI].rotation.y += 0.004;
      r.render(scene, cam);
    };
    loop();
    const ro = new ResizeObserver(() => { r.setSize(W(), Hh()); cam.aspect = W() / Hh(); cam.updateProjectionMatrix(); });
    ro.observe(el);
    return () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp); cv.removeEventListener('wheel', onWheel);
      r.dispose(); el.removeChild(cv);
    };
  }, [items]);

  const sizes = sel?.options?.[0]?.values ?? [];
  const soldOut = !!sel && sel.trackStock && sel.stock <= 0;

  return (
    <div className="relative w-full" style={{ height: '82vh' }}>
      <div ref={host} className="absolute inset-0" />
      <Link to="/" className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow">Back</Link>
      {missing > 0 && <div className="absolute right-3 top-3 rounded bg-white/90 px-2 py-1 text-[11px] shadow">{missing} without 3D model (shown flat)</div>}
      {!sel && <div className="pointer-events-none absolute bottom-16 left-0 right-0 text-center text-xs text-black/50">Drag or scroll to walk. Tap a garment.</div>}
      <div className="absolute bottom-3 left-1/2 flex max-w-[92%] -translate-x-1/2 gap-1 overflow-x-auto rounded-full bg-white/95 p-1 shadow">
        {tabs.map((t) => (
          <button key={t} onClick={() => { api.current?.clear(); setTab(t); }}
            className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ' + (t === tab ? 'bg-black text-white' : 'text-black')}>{t}</button>
        ))}
      </div>
      {sel && (
        <div className="absolute bottom-16 right-3 w-64 rounded-2xl bg-white p-4 shadow-xl">
          <button className="absolute right-3 top-2 text-sm" onClick={() => { api.current?.clear(); setSel(null); }}>x</button>
          <div className="text-[11px] text-black/50">{sel.categoryName}</div>
          <div className="text-sm font-semibold">{sel.name}</div>
          <div className="mb-2 text-sm">{money(sel.price)}</div>
          {sizes.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {sizes.map((s) => (
                <button key={s} onClick={() => setSize(s)}
                  className={'rounded border px-2 py-1 text-xs ' + (s === size ? 'bg-black text-white' : '')}>{s}</button>
              ))}
            </div>
          )}
          <button disabled={soldOut} onClick={() => { add(sel, 1, size); setAdded(true); }}
            className={'w-full rounded-xl py-2 text-sm font-semibold text-white ' + (added ? 'bg-green-600' : 'bg-black') + (soldOut ? ' opacity-40' : '')}>
            {soldOut ? 'Sold out' : added ? 'Added to cart' : 'Add to cart'}
          </button>
          <Link to={`/product/${sel.slug || sel.id}`} className="mt-2 block text-center text-xs underline">Details</Link>
        </div>
      )}
    </div>
  );
}