# 용원 캡슐 27개와 뽑기 기계(캡컷, 회색 단색 바탕) → assets/marble/items/orbs/{캡슐}.webp(320) · town/gacha.webp · town/gacha-dial.webp
#   python3 scripts/marble/orbart.py <원본 폴더>
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble'); Q = Image.LANCZOS
SHEET = {  # 왼쪽 위부터 차례로(그림 목록 data.py 와 같음)
    'orbs-gold': 'balloon lock scooter ttakji', 'orbs-pearl-a': 'top yoyo home twice dash horn', 'orbs-pearl-b': 'block slip toxin umbrella mirror hand',
    'orbs-black': 'vhalf vwipe vcool vbreak', 'orbs-purple': 'vsleep vswap vweb vleech vban vrain', 'orbs-cure': 'cure'}
os.makedirs(OUT + '/items/orbs', exist_ok=True)
for f, names in SHEET.items():
    im = Image.open(f'{SRC}/{f}-v1.png').convert('RGB'); a = np.asarray(im).astype(float); bg = np.median(a[-60:].reshape(-1, 3), 0); m = nd.binary_fill_holes(nd.binary_closing(np.abs(a - bg).max(2) > 14, iterations=4)); lab, _ = nd.label(m)
    box = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in nd.find_objects(lab) if s[0].stop - s[0].start > 300]; box.sort(key=lambda b: (round(b[1] / 300), b[0])); names = names.split(); assert len(box) == len(names), (f, len(box))
    for n, (x0, y0, x1, y1) in zip(names, box):
        c = im.crop((x0, y0, x1, y1)); w, h = c.size; k = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(k).ellipse((5, 5, w * 2 - 6, h * 2 - 6), fill=255); c = c.convert('RGBA'); c.putalpha(k.resize((w, h), Q)); c.convert('RGBa').resize((320, 320), Q).convert('RGBA').save(f'{OUT}/items/orbs/{n}.webp', 'WEBP', quality=88, method=6)
# 기계: 원본의 (600, 200) 부터 850 × 1650. 바탕만 지우고, 손잡이는 돌아가게 따로
im = Image.open(f'{SRC}/gacha-machine-v1.png').convert('RGB').crop((600, 200, 1450, 1850)); a = np.asarray(im).astype(float); bg = np.median(a[:30].reshape(-1, 3), 0); lab, _ = nd.label(np.abs(a - bg).max(2) < 13); out = np.isin(lab, [v for v in np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]) if v]); f = nd.binary_erosion(nd.binary_opening(~out, iterations=2)); al = Image.fromarray((nd.gaussian_filter(f.astype(float), .8) * 255).astype('uint8'))
m = im.convert('RGBA'); m.putalpha(al); m.crop((27, 40, 827, 1628)).convert('RGBa').resize((600, 1191), Q).convert('RGBA').save(OUT + '/town/gacha.webp', 'WEBP', quality=90, method=6)
d = im.crop((424 - 144, 1158 - 144, 424 + 144, 1158 + 144)).convert('RGBA'); k = Image.new('L', (576, 576)); ImageDraw.Draw(k).ellipse((4, 4, 571, 571), fill=255); d.putalpha(k.resize((288, 288), Q)); d.save(OUT + '/town/gacha-dial.webp', 'WEBP', quality=90, method=6)
