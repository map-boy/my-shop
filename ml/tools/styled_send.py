"""Raw showroom cut-outs -> white-background JPEGs in ml/data/styled/send (g01_f.jpg = front, g01_b.jpg = back)."""
import json
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]; pub = root / 'public/showroom'; out = root / 'ml/data/styled/send'
man = json.loads((pub / 'manifest.json').read_text(encoding='utf-8'))
for m in man:
    for key, suf in (('image_raw', 'f'), ('back_raw', 'b')):
        rel = m.get(key) or m.get('image' if suf == 'f' else 'back')
        if not rel: continue
        im = Image.open(pub / Path(rel).name).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        bg = bg.convert('RGB'); bg.thumbnail((1024, 1024)); bg.save(out / (Path(m['glb']).stem + '_' + suf + '.jpg'), quality=92)
print('ok', len(list(out.glob('*.jpg'))), 'files in', out)