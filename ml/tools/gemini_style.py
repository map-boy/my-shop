"""Restyle showroom garments with Gemini (ghost-mannequin studio shots), keep the real garment faithful.
  python ml/tools/gemini_style.py            # test on 2 garments first
  python ml/tools/gemini_style.py --all      # all garments in public/showroom/manifest.json
  python ml/tools/gemini_style.py --revert   # back to the raw cut-outs
Key: env GEMINI_API_KEY or a GEMINI_API_KEY=... line in .env.local (no VITE_ prefix, never bundled). Model: env GEMINI_IMAGE_MODEL or auto-picked."""
import argparse, base64, io, json, os, re, sys, time
from pathlib import Path
import numpy as np, requests
from PIL import Image
from rembg import remove, new_session

ap = argparse.ArgumentParser()
ap.add_argument('--all', action='store_true'); ap.add_argument('--limit', type=int, default=2)
ap.add_argument('--revert', action='store_true'); ap.add_argument('--only', type=int, nargs='*')
a = ap.parse_args()
root = Path(__file__).resolve().parents[2]
pub = root / 'public/showroom'; mf = pub / 'manifest.json'
cmp_dir = root / 'ml/data/styled'; cmp_dir.mkdir(parents=True, exist_ok=True)
man = json.loads(mf.read_text(encoding='utf-8'))

if a.revert:
    for m in man:
        if 'image_raw' in m: m['image'] = m.pop('image_raw')
        if 'back_raw' in m: m['back'] = m.pop('back_raw')
    mf.write_text(json.dumps(man, indent=1), encoding='utf-8'); print('reverted'); sys.exit()

key = os.environ.get('GEMINI_API_KEY', '')
if not key and (root / '.env.local').exists():
    mm = re.search(r'^GEMINI_API_KEY=(.+)$', (root / '.env.local').read_text(encoding='utf-8'), re.M)
    key = mm.group(1).strip().strip('"\'') if mm else ''
if not key: sys.exit('No GEMINI_API_KEY. Create one at https://aistudio.google.com/apikey then:  $env:GEMINI_API_KEY="..."')
H = {'x-goog-api-key': key}; API = 'https://generativelanguage.googleapis.com/v1beta/'

model = os.environ.get('GEMINI_IMAGE_MODEL', '')
if not model:
    r = requests.get(API + 'models?pageSize=200', headers=H, timeout=60); r.raise_for_status()
    ms = [x['name'] for x in r.json().get('models', []) if 'image' in x['name'] and 'generateContent' in x.get('supportedGenerationMethods', []) and 'imagen' not in x['name']]
    print('image models:', ms)
    if not ms: sys.exit('no image-capable model on this key')
    model = next((n for n in ms if 'flash' in n), ms[0])
model = model.replace('models/', ''); print('using', model)

FRONT = ("Professional e-commerce product photo of this exact garment, FRONT view, on an invisible (ghost) mannequin so it holds a natural worn 3D shape, "
 "steamed and wrinkle-free, centered, plain pure white background, soft even studio lighting, no hanger, no strings, no props, no model, no added text. "
 "Keep EXACTLY the same fabric, colour, print, logos, lettering, buttons, collar, sleeve length and proportions as the photo. Do not redesign, add or remove anything. Portrait 4:5.")
BACK = ("Same garment, BACK view, same ghost-mannequin studio style, white background, wrinkle-free. The FIRST image is the back of the garment: copy its back details exactly "
 "(ties, seams, prints, lettering). The SECOND image is the front, only for colour and fabric reference. Do not redesign, add or remove anything. Portrait 4:5.")

def white_jpeg(p):
    im = Image.open(p).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
    bg = bg.convert('RGB'); bg.thumbnail((1024, 1024)); b = io.BytesIO(); bg.save(b, 'JPEG', quality=90)
    return {'inline_data': {'mime_type': 'image/jpeg', 'data': base64.b64encode(b.getvalue()).decode()}}

def gen(parts):
    body = {'contents': [{'parts': parts}], 'generationConfig': {'responseModalities': ['IMAGE', 'TEXT']}}
    r = requests.post(API + 'models/%s:generateContent' % model, headers=H, json=body, timeout=240)
    if r.status_code != 200: print('  API', r.status_code, r.text[:300]); return None
    for c in r.json().get('candidates', []):
        for p in c.get('content', {}).get('parts', []):
            d = p.get('inlineData') or p.get('inline_data')
            if d: return Image.open(io.BytesIO(base64.b64decode(d['data']))).convert('RGB')
            if p.get('text'): print('  note:', p['text'][:120])
    return None

sess = new_session('silueta')
def cut(im, dst):
    rg = remove(im, session=sess); ar = np.array(rg)[:, :, 3]
    ys, xs = np.where(ar > 20)
    if len(xs) == 0: return None
    rg = rg.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); rg.thumbnail((700, 700)); rg.save(dst); return rg

def mean_rgb(img):
    x = np.array(img.convert('RGBA')); m = x[:, :, 3] > 128
    return x[:, :, :3][m].mean(0) if m.any() else np.zeros(3)

idx = a.only if a.only else (range(len(man)) if a.all else range(min(a.limit, len(man))))
rows = []
for i in idx:
    m = man[i]; raw_f = m.get('image_raw', m['image']); raw_b = m.get('back_raw', m.get('back'))
    fp = root / 'public' / raw_f.lstrip('/'); bp = root / 'public' / raw_b.lstrip('/') if raw_b else None
    gid = Path(raw_f).stem; print(gid, m['name'])
    f_im = gen([{'text': FRONT}, white_jpeg(fp)]); time.sleep(2)
    b_im = gen([{'text': BACK}, white_jpeg(bp), white_jpeg(fp)]) if bp else None; time.sleep(2)
    if f_im is None: print('  front failed, kept raw'); continue
    fo = cut(f_im, pub / (gid + '_s.png'))
    if fo is None: print('  front cut failed'); continue
    d = np.linalg.norm(mean_rgb(Image.open(fp)) - mean_rgb(fo))
    print('  colour drift %.0f %s' % (d, '<- CHECK: Gemini may have changed the colour' if d > 45 else 'ok'))
    m.setdefault('image_raw', raw_f); m['image'] = '/showroom/%s_s.png' % gid
    if b_im is not None:
        bo = cut(b_im, pub / (gid + '_sb.png'))
        if bo is not None: m.setdefault('back_raw', raw_b); m['back'] = '/showroom/%s_sb.png' % gid
    rows.append((Image.open(fp).convert('RGBA'), fo))
    mf.write_text(json.dumps(man, indent=1), encoding='utf-8')

if rows:
    W = 360; sheet = Image.new('RGB', (W * 2, 450 * len(rows)), (200, 200, 200))
    for k, (r0, r1) in enumerate(rows):
        for j, im in enumerate((r0, r1)):
            t = im.copy(); t.thumbnail((W - 8, 440)); sheet.paste(t, (j * W + 4, k * 450 + 4), t)
    sheet.save(cmp_dir / '_compare.jpg', quality=90); print('compare (left raw, right styled):', cmp_dir / '_compare.jpg')