"""Gemini results in ml/data/styled/in -> background removed -> public/showroom/gNN_s.png / gNN_sb.png -> manifest.
  python ml/tools/styled_import.py            (revert: python ml/tools/gemini_style.py --revert)"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from rembg import remove, new_session
root = Path(__file__).resolve().parents[2]; pub = root / 'public/showroom'; inn = root / 'ml/data/styled/in'
man = json.loads((pub / 'manifest.json').read_text(encoding='utf-8')); sess = new_session('silueta')
def find(gid, suf):
    for e in ('png', 'jpg', 'jpeg', 'webp'):
        p = inn / ('%s_%s.%s' % (gid, suf, e))
        if p.exists(): return p
def cut(p, dst):
    rg = remove(Image.open(p).convert('RGB'), session=sess); ar = np.array(rg)[:, :, 3]; ys, xs = np.where(ar > 20)
    if len(xs) == 0: return None
    rg = rg.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); rg.thumbnail((700, 700)); rg.save(dst); return rg
def mean(im):
    x = np.array(im.convert('RGBA')); k = x[:, :, 3] > 128
    return x[:, :, :3][k].mean(0) if k.any() else np.zeros(3)
for m in man:
    gid = Path(m['glb']).stem; f = find(gid, 'f'); b = find(gid, 'b')
    if f:
        o = cut(f, pub / (gid + '_s.png'))
        if o is not None:
            raw = m.setdefault('image_raw', m['image']); d = np.linalg.norm(mean(Image.open(pub / Path(raw).name)) - mean(o))
            m['image'] = '/showroom/%s_s.png' % gid; print(gid, 'front ok, colour drift %.0f%s' % (d, '  <- CHECK colour' if d > 45 else ''))
    if b:
        o = cut(b, pub / (gid + '_sb.png'))
        if o is not None: m.setdefault('back_raw', m.get('back')); m['back'] = '/showroom/%s_sb.png' % gid; print(gid, 'back ok')
(pub / 'manifest.json').write_text(json.dumps(man, indent=1), encoding='utf-8')