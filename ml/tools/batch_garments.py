"""ml/data/test photos -> score -> cutout PNG + inflated GLB for the best -> public/showroom + manifest.json
python ml/tools/batch_garments.py [--src ml/data/test] [--top 12] [--min 0.5]"""
import argparse, json, subprocess, sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageOps, ImageDraw
from rembg import remove, new_session

ap = argparse.ArgumentParser()
ap.add_argument('--src', default='ml/data/test'); ap.add_argument('--top', type=int, default=12)
ap.add_argument('--min', type=float, default=0.5)
a = ap.parse_args()
root = Path(__file__).resolve().parents[2]
src = root / a.src; cut = root / 'ml/data/cutouts'; out = root / 'public/showroom'
cut.mkdir(parents=True, exist_ok=True); out.mkdir(parents=True, exist_ok=True)
sess = new_session('silueta')

def analyse(f):
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    k = 1024 / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    m = np.array(remove(im, session=sess, only_mask=True))
    m = ((m > 127).astype(np.uint8)) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs: return im, None, (0, 0, 1, 1), 0.0, 'no-mask'
    cs = sorted(cs, key=cv2.contourArea, reverse=True)
    c = cs[0]; area = cv2.contourArea(c); h, w = m.shape
    x, y, bw, bh = cv2.boundingRect(c)
    frac = area / (w * h); sol = area / (cv2.contourArea(cv2.convexHull(c)) or 1)
    touch = int(x <= 2) + int(y <= 2) + int(x + bw >= w - 2) + int(y + bh >= h - 2)
    second = cv2.contourArea(cs[1]) / area if len(cs) > 1 else 0
    s = 1.0; why = []
    if frac < 0.12 or frac > 0.85: s -= 0.5; why.append('size%.2f' % frac)
    if touch: s -= 0.25 * touch; why.append('edge%d' % touch)
    if sol < 0.85: s -= (0.85 - sol) * 1.5; why.append('solid%.2f' % sol)
    if second > 0.15: s -= 0.3; why.append('multi')
    mm = np.zeros_like(m); cv2.drawContours(mm, [c], -1, 255, -1)
    return im, mm, (x, y, bw, bh), max(0.0, min(1.0, s)), ','.join(why)

rows = []
for f in sorted(src.glob('*.jpg')):
    im, mm, (x, y, bw, bh), s, why = analyse(f)
    png = cut / (f.stem + '.png')
    if mm is not None:
        mg = 10; x0, y0 = max(0, x - mg), max(0, y - mg)
        rgba = np.dstack([np.array(im), mm])[y0:y + bh + mg, x0:x + bw + mg]
        Image.fromarray(rgba, 'RGBA').save(png)
    rows.append(dict(f=f, png=png, score=s, why=why, ratio=bh / bw))
    print('%-48s score %.2f  %s' % (f.name, s, why))

# contact sheet so you can eyeball every cut
cols, tw, th = 6, 200, 300
sheet = Image.new('RGB', (cols * tw, ((len(rows) + cols - 1) // cols) * (th + 16)), (190, 190, 190))
d = ImageDraw.Draw(sheet)
for i, r in enumerate(rows):
    if r['png'].exists():
        t = Image.open(r['png']).convert('RGBA'); t.thumbnail((tw - 8, th - 8))
        sheet.paste(t, ((i % cols) * tw + 4, (i // cols) * (th + 16) + 4), t)
    d.text(((i % cols) * tw + 4, (i // cols) * (th + 16) + th), '%d  %.2f' % (i, r['score']), fill=(0, 0, 0))
sheet.save(cut / '_sheet.jpg', quality=88)

best = [r for r in sorted(rows, key=lambda r: -r['score']) if r['score'] >= a.min][:a.top]
manifest = []
for n, r in enumerate(best, 1):
    gid = 'g%02d' % n; glb = out / (gid + '.glb')
    trousers = r['ratio'] > 1.8
    cmd = [sys.executable, str(root / 'ml/tools/garment_to_glb_inflate.py'), str(r['f']), str(glb),
           '--rembg', '--width-cm', '45' if trousers else '52']
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0 or not glb.exists():
        print('GLB FAILED', r['f'].name, p.stderr[-300:]); continue
    mb = glb.stat().st_size / 1048576
    if mb > 3.8: print('WARN over 4 MB admin limit: %s %.1f MB' % (gid, mb))
    th2 = Image.open(r['png']).convert('RGBA'); th2.thumbnail((512, 512)); th2.save(out / (gid + '.png'))
    manifest.append(dict(name='Garment %02d' % n, glb='/showroom/%s.glb' % gid, image='/showroom/%s.png' % gid,
                         category='Trousers' if trousers else 'Tops', price=15000, score=round(r['score'], 2), source=r['f'].name))
    print('built', gid, '%.2f MB' % mb, manifest[-1]['category'], r['f'].name)
(out / 'manifest.json').write_text(json.dumps(manifest, indent=1), encoding='utf-8')
print('manifest', len(manifest), 'items; sheet:', cut / '_sheet.jpg')