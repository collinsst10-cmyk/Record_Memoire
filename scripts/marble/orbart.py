# 용원 캡슐 27개(캡컷, 회색 단색 바탕) → assets/marble/items/orbs/{캡슐}.webp(320). 뽑기 기계는 gachart.py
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
