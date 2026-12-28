# 판 바닥 칸 한 벌(캡컷 tiles-v1.png, 자홍 바탕 3x2: 흰 도자기 · 찬스 · 마카오 / 국세청 · 민트 · 보라) → board/tile-rim.webp(황동 가장자리만) · tile-chance · tile-macau · tile-tax.webp(가장자리 포함 한 칸, 372 x 732)
#   python scripts/marble/tileset.py <tiles-v1.png>
# 칸은 가로 1 : 세로 1.97 이라 원본(1 : 1.62)보다 김 → 그림(물음표 · 칩 · %)은 늘리지 않고 위아래의 빈 바닥만 늘림. 마카오 · 국세청은 아래쪽 이름 띠를 뺀 자리의 가운데로 옮김
import os, sys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board'); W, H, B = 372, 732, 232  # B = 이름 띠 높이(scene.js BAND .58)
im = Image.open(sys.argv[1]).convert('RGB'); BOX = {'pearl': (153, 146), 'chance': (768, 146), 'macau': (1384, 146), 'tax': (153, 1079)}
def cut(k): x, y = BOX[k]; return im.crop((x + 3, y + 3, x + 508, y + 823)).resize((W, round(820 * W / 505)), Image.LANCZOS)
E = 26  # 가장자리(황동 + 둥근 모서리)
def tall(p, up, big=1):  # 가운데 그림을 up 만큼 위에 두고 위아래 바닥만 늘림. big = 그림을 키우는 배율(가운데만 잘라 넓힘, 가장자리는 그대로)
    if big > 1: q = p.resize((round(W * big), round(p.height * big)), Image.LANCZOS); x, y = (q.width - W) // 2, (q.height - p.height) // 2; q = q.crop((x, y, x + W, y + p.height)); f = Image.new('L', p.size); f.paste(255, (E, E, W - E, p.height - E)); p = Image.composite(q, p, f.filter(ImageFilter.GaussianBlur(5)))
    h = p.height; a, b = round(h * .14), round(h * .86); mid = b - a; top = round((H - mid) / 2 - up); o = Image.new('RGB', (W, H)); o.paste(p.crop((0, 0, W, E)), (0, 0)); o.paste(p.crop((0, E, W, a)).resize((W, top - E), Image.BICUBIC), (0, E)); o.paste(p.crop((0, a, W, b)), (0, top)); low = top + mid; o.paste(p.crop((0, b, W, h - E)).resize((W, H - E - low), Image.BICUBIC), (0, low)); o.paste(p.crop((0, h - E, W, h)), (0, H - E)); return o
yy, xx = np.mgrid[0:H, 0:W] + .5
def round_(i, r): d = np.hypot(np.maximum(0, np.maximum(i + r - xx, xx - (W - i - r))), np.maximum(0, np.maximum(i + r - yy, yy - (H - i - r)))); return np.clip(r - d + .5, 0, 1)
out = round_(3, 24)  # 둥근 모서리에 비친 자홍색을 덜어 냄
def save(a, al, n): Image.fromarray(np.dstack([a, al * 255]).round().astype('uint8'), 'RGBA').save(f'{OUT}/{n}.webp', 'WEBP', quality=90, method=6); print(n, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB')
rim = np.asarray(tall(cut('pearl'), 0)).astype(float); save(rim, out * (1 - round_(11, 16)), 'tile-rim')
for k, up, big in (('chance', 0, 1.42), ('macau', B / 2 - 10, 1.08), ('tax', B / 2 - 10, 1.08)): save(np.asarray(ImageEnhance.Brightness(ImageEnhance.Color(tall(cut(k), up, big)).enhance(1.25)).enhance(1.14)).astype(float), out, 'tile-' + k)
