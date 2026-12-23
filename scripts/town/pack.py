"""구운 PNG → 화면용 webp + 자리표(sprites.json). python pack.py 굽은폴더 나올폴더"""
import sys, os, json, glob; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
PPU = 112
SH = {'sail': (6, 3, 1.87), 'junho': (8, 4, .5), 'joan': (8, 4, .5), 'rabbit': (8, 4, .5)}
UP = {'townhall': 2.05, 'cafe': 1.5, 'yarnshop': 1.9, 'windmill': 1.4, 'house1': .7, 'house2': 1.1, 'house3': 1.8, 'fountain': .5, 'market': .6, 'wheat': .2, 'tree1': .8, 'tree2': .8, 'blossom': .9, 'pine': .8, 'bush': .2, 'bench': .2, 'lamp': .6, 'boat': 1.3, 'pen': .3, 'pond': .2}


def shadow(im, C, R):
    """그림자만 있는 자리: 희미한 얼룩을 지우고, 조금 옅게, 칸 가장자리로 갈수록 사라지게"""
    p = np.asarray(im.convert('RGBA')).copy(); a = p[..., 3].astype(np.float32); m = (p[..., :3].max(-1) < 12) & (a < 235); H, W = a.shape; h, w = H // R, W // C
    f = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .13), 0, 1); e = np.tile(np.minimum.outer(f(h), f(w)), (R, C)); E = np.zeros_like(a); E[:h * R, :w * C] = e
    E = E * E * (3 - 2 * E); p[..., 3] = np.where(m, np.clip(a - 14, 0, 255) * 255 / 241 * .74 * E, a).astype(np.uint8); p[..., :3][m] = (14, 30, 34)
    return Image.fromarray(p)


def grade(im):
    """선명하고 따뜻하게: 살짝 S 곡선 + 채도"""
    if os.environ.get('TOON') == '1': return im.convert('RGBA')
    im = im.convert('RGBA'); a = im.getchannel('A'); x = np.arange(256) / 255; c = np.clip(x + .10 * np.sin((x - .5) * 2 * np.pi) * .5 + .015, 0, 1)
    rgb = im.convert('RGB').point([int(v * 255) for v in c] * 3); g = np.asarray(rgb, np.float32); l = g @ np.array([.3, .59, .11], np.float32)
    g = np.clip(l[..., None] + (g - l[..., None]) * 1.13, 0, 255).astype(np.uint8); o = Image.fromarray(g); o.putalpha(a); return o


meta = {}
for f in sorted(glob.glob(SRC + '/*.png')):
    n = os.path.basename(f)[:-4]; raw = Image.open(f); C, R = SH.get(n, (1, 1))[:2]; im = grade(raw if n == 'land' or n.startswith(('cob', 'i_')) else shadow(raw, C, R))
    if n == 'land': im.convert('RGB').save(f'{OUT}/land.webp', quality=86, method=5); meta[n] = {'ppu': im.width / 50}; continue
    C, R, up = SH.get(n, (1, 1, UP.get(n, 0))); w, h = im.width // C, im.height // R
    A = np.asarray(im.getchannel('A')) > 4
    box = np.zeros((h, w), bool)
    for r in range(R):
        for c in range(C): box |= A[r * h:(r + 1) * h, c * w:(c + 1) * w]
    ys, xs = np.where(box.any(1))[0], np.where(box.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    if (x0 == 0 or y0 == 0 or x1 == w or y1 == h) and not n.startswith('cob'): print('잘림?', n, x0, y0, w - x1, h - y1)
    o = Image.new('RGBA', ((x1 - x0) * C, (y1 - y0) * R))
    for r in range(R):
        for c in range(C): o.paste(im.crop((c * w + x0, r * h + y0, c * w + x1, r * h + y1)), (c * int(x1 - x0), r * int(y1 - y0)))
    o.save(f'{OUT}/{n}.webp', quality=88, method=5)
    meta[n] = {'w': int(x1 - x0), 'h': int(y1 - y0), 'ax': float(w / 2 - x0), 'ay': float(h / 2 + up * PPU - y0), 'c': C, 'r': R}   # ax, ay: 바닥 원점의 자리
json.dump(meta, open(f'{OUT}/sprites.json', 'w'), separators=(',', ':')); print(len(meta), sum(os.path.getsize(p) for p in glob.glob(OUT + '/*')) // 1024, 'KB')
