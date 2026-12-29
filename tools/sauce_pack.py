# Crops and packs what sauce-art.mjs rendered. Called by it.
import json, sys, os
from PIL import Image, ImageChops
d, root = sys.argv[1], sys.argv[2]; out = root + 'assets/sauce/'; v = json.load(open(d + '/view.json'))
op = lambda n: Image.open(f'{d}/{n}.png').convert('RGBA')
base = op('base'); W, H = base.size; top = base.getbbox()[1] - 24
looks = [[op(f'look-{m}-{i}') for i in range(7)] for m in range(3)]
box = None
for row in looks:
    for im in row:
        b = ImageChops.difference(im, base).convert('RGB').point(lambda q: 255 if q > 26 else 0).getbbox()
        if b is None: continue
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
cx = W / 2; x0, y0, x1, y1 = max(0, box[0] - 6), max(top, box[1] - 6), min(W, box[2] + 6), min(box[3] + 6, int(v['edge']) + 40); w, h = x1 - x0, y1 - y0
base.crop((0, top, W, H)).save(out + 'base.webp', quality=82, method=6, alpha_quality=90)
k = 0.74; cw, ch = round(w * k), round(h * k); sheet = Image.new('RGBA', (cw * 7, ch * 3))
for m, row in enumerate(looks):
    for i, im in enumerate(row): sheet.paste(im.crop((x0, y0, x1, y1)).resize((cw, ch), Image.LANCZOS), (i * cw, m * ch))
sheet.save(out + 'looks.webp', quality=70, method=6, alpha_quality=85)
f = op('front'); fb = f.getbbox(); f.crop(fb).save(out + 'front.webp', quality=84, method=6)
bb = None
for n in ('green', 'white', 'red'):
    b = op('bottle-' + n).getbbox(); bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
bs = Image.new('RGBA', ((bb[2] - bb[0]) * 3, bb[3] - bb[1]))
for i, n in enumerate(('green', 'white', 'red')): bs.paste(op('bottle-' + n).crop(bb), (i * (bb[2] - bb[0]), 0))
bs.save(out + 'bottles.webp', quality=84, method=6)
edge = int(round(v['edge'])); stops = lambda x: ', '.join('#%02x%02x%02x %.1f%%' % (*[round(sum(base.getpixel((x + a, min(H - 1, y)))[c] for a in range(6)) / 6) for c in range(3)], 100 * (y - top) / (H - top)) for y in [edge + 6 + round((H - 8 - edge) * t / 9) for t in range(10)])
view = dict(w=W, h=H - top, M=[round(q, 6) for q in v['M']], W=W, H=H, top=top, edge=round(100 * (edge - top) / (H - top), 2), eye=[round(q, 4) for q in v['eye']], look=dict(x=x0, y=y0 - top, w=w, h=h, cw=cw, ch=ch), front=dict(x=fb[0], y=fb[1] - top), bottle=dict(w=bb[2] - bb[0], h=bb[3] - bb[1], tx=round(v['tip'][0] - bb[0], 1), ty=round(v['tip'][1] - bb[1], 1)), left=stops(2), right=stops(W - 10))
open(root + 'src/sauce-view.js', 'w').write('// Written by tools/sauce-art.mjs: where things are in the pre-rendered sauce scene.\nexport default ' + json.dumps(view) + ';\n')
for n in sorted(os.listdir(out)): print(n, os.path.getsize(out + n) // 1024, 'kB', Image.open(out + n).size)
