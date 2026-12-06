"""Front+back photo pairs -> ONE two-sided GLB per garment (front photo on the front face, back photo on the back face).
python ml/tools/batch_pairs.py [--src ml/data/test] [--step 7] [--depth-cm 8]
Pairs = consecutive files in name order: 1st = front, 2nd = back (matches ml/data/cutouts/_sheet.jpg: 0+1, 2+3, ...).
Hanger/strings are removed by morphological opening; silhouette = front mask AND mirrored back mask; Delaunay mesh = smooth edges."""
import argparse, io, json
from pathlib import Path
import numpy as np, cv2, trimesh
from PIL import Image, ImageOps
from rembg import remove, new_session
from scipy.spatial import Delaunay
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals

ap = argparse.ArgumentParser()
ap.add_argument('--src', default='ml/data/test'); ap.add_argument('--step', type=int, default=7)
ap.add_argument('--depth-cm', type=float, default=8.0)
a = ap.parse_args()
root = Path(__file__).resolve().parents[2]
out = root / 'public/showroom'; out.mkdir(parents=True, exist_ok=True)
sess = new_session('silueta')
CW = 600

def largest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n < 2: return None
    i = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    return ((lab == i) * 255).astype(np.uint8)

def load(f):
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    k = 1024 / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    m = ((np.array(remove(im, session=sess, only_mask=True)) > 127) * 255).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    k = (max(9, int(0.025 * max(m.shape)))) | 1
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    m = largest(m)
    if m is None: return None
    x, y, w, h = cv2.boundingRect(m)
    return np.array(im)[y:y + h, x:x + w], m[y:y + h, x:x + w]

def build(ff, bf, gid):
    F0, B0 = load(ff), load(bf)
    if F0 is None or B0 is None: print('SKIP no mask', ff.name); return None
    fi, fm = F0; bi, bm = B0
    ratio = fi.shape[0] / fi.shape[1]
    ch = min(1000, round(CW * ratio))
    fi = cv2.resize(fi, (CW, ch), interpolation=cv2.INTER_AREA); bi = cv2.resize(bi, (CW, ch), interpolation=cv2.INTER_AREA)
    fm = cv2.resize(fm, (CW, ch), interpolation=cv2.INTER_NEAREST)
    bm0 = cv2.resize(bm, (CW, ch), interpolation=cv2.INTER_NEAREST)
    bm = np.ascontiguousarray(cv2.resize(bm, (CW, ch), interpolation=cv2.INTER_NEAREST)[:, ::-1])
    m = cv2.erode(cv2.bitwise_and(fm, bm), np.ones((3, 3), np.uint8), iterations=2)
    m = largest(m)
    if m is None or m.sum() < 0.5 * fm.sum():
        print('WARN back does not align, using front silhouette:', ff.name); m = largest(cv2.erode(fm, np.ones((3, 3), np.uint8), iterations=2))
    dist = cv2.distanceTransform(m, cv2.DIST_L2, 5); dmax = float(dist.max()) or 1.0
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=len)[:, 0, :].astype(float); cc = np.r_[c, c[:1]]
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(cc, axis=0).T))]
    nb = max(12, int(seg[-1] / a.step)); t = np.linspace(0, seg[-1], nb, endpoint=False)
    Bp = np.c_[np.interp(t, seg, cc[:, 0]), np.interp(t, seg, cc[:, 1])]
    gy, gx = np.mgrid[0:ch:a.step, 0:CW:a.step]; gx = gx.ravel(); gy = gy.ravel()
    ok = dist[gy, gx] > a.step * 0.8
    Ip = np.c_[gx[ok], gy[ok]].astype(float)
    P = np.r_[Bp, Ip]; nbp = len(Bp)
    simp = Delaunay(P).simplices; S = P[simp]; cen = S.mean(1)
    cx = np.clip(cen[:, 0].round().astype(int), 0, CW - 1); cy = np.clip(cen[:, 1].round().astype(int), 0, ch - 1)
    el = np.maximum.reduce([np.hypot(*(S[:, i] - S[:, (i + 1) % 3]).T) for i in range(3)])
    simp = simp[(m[cy, cx] > 0) & (el < a.step * 2.6)]
    wm = 0.52 if ratio <= 1.6 else 0.40; s = wm / CW
    X = (P[:, 0] - CW / 2) * s; Y = -P[:, 1] * s
    Z = np.r_[np.zeros(nbp), (a.depth_cm / 100.0) * np.sqrt(dist[Ip[:, 1].astype(int), Ip[:, 0].astype(int)] / dmax)]
    ar = (X[simp[:, 1]] - X[simp[:, 0]]) * (Y[simp[:, 2]] - Y[simp[:, 0]]) - (Y[simp[:, 1]] - Y[simp[:, 0]]) * (X[simp[:, 2]] - X[simp[:, 0]])
    simp = np.where((ar < 0)[:, None], simp[:, ::-1], simp)
    n = len(P)
    V = np.r_[np.c_[X, Y, Z], np.c_[X, Y, -Z]]
    Fc = np.r_[simp, simp[:, ::-1] + n]
    u = P[:, 0] / CW; v = 1 - P[:, 1] / ch
    UV = np.r_[np.c_[u * 0.5, v], np.c_[0.5 + (1 - u) * 0.5, v]]
    buf = io.BytesIO(); Image.fromarray(np.hstack([fi, bi])).save(buf, 'JPEG', quality=85); buf.seek(0)
    mat = PBRMaterial(baseColorTexture=Image.open(buf), doubleSided=True, metallicFactor=0.0, roughnessFactor=1.0)
    mesh = trimesh.Trimesh(V, Fc, visual=TextureVisuals(uv=UV, material=mat), process=False)
    _ = mesh.vertex_normals
    mesh.export(out / (gid + '.glb'))
    th = Image.fromarray(np.dstack([fi, m]), 'RGBA'); th.thumbnail((512, 512)); th.save(out / (gid + '.png'))
    tb = Image.fromarray(np.dstack([bi, bm0]), 'RGBA'); tb.thumbnail((512, 512)); tb.save(out / (gid + '_b.png'))
    mb = (out / (gid + '.glb')).stat().st_size / 1048576
    print('%s %.2f MB tris %d  %s + %s' % (gid, mb, len(Fc), ff.name, bf.name))
    return dict(name='Garment %02d' % int(gid[1:]), glb='/showroom/%s.glb' % gid, image='/showroom/%s.png' % gid, back='/showroom/%s_b.png' % gid,
                category='Tops' if ratio <= 1.6 else 'Long pieces', price=15000, front=ff.name, back=bf.name)

files = sorted((root / a.src).glob('*.jpg'))
for old in list(out.glob('g*.glb')) + list(out.glob('g*.png')): old.unlink()
manifest = []
for i in range(0, len(files) - 1, 2):
    r = build(files[i], files[i + 1], 'g%02d' % (i // 2 + 1))
    if r: manifest.append(r)
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1), encoding='utf-8')
print('built', len(manifest), 'two-sided garments from', len(files), 'photos')