# 올림픽 개최 도시 장식(사용자가 만든 2x2 시트 · 자홍 바탕) → 게임용 한 장: 배경을 지우고 불꽃을 몸통에서 떼어 냄(불꽃만 따로 일렁이게)
#   python scripts/marble/olyart.py <원본.png>  →  assets/marble/effects/fx-oly.webp   (칸 순서는 js/fxart.js 의 표와 같음)
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects/fx-oly.webp')
N, SIZE, Z = 2, 384, .7  # 한 줄의 칸 수, 칸 크기, 원본(1280) 대비 크기 — 몸통끼리 크기 비율을 지키려고 모두 같게
f = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1280, 1280), Image.LANCZOS)).astype(float)
m = np.clip((np.minimum(f[..., 0], f[..., 2]) - f[..., 1]) / 255, 0, 1)  # 자홍이 섞인 정도(초록만 낮음). 파랑 리본 · 금빛은 거의 0
al = np.clip((1 - m - .12) / .72, 0, 1); solid = nd.binary_erosion(al > .97, iterations=2)
near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True); d = nd.distance_transform_edt(~solid)
rgb = np.where(((al < .995) & (d < 12))[..., None], f[near[0], near[1]], f)  # 가장자리는 안쪽 색을 끌어와 자홍이 비치지 않게
a = np.dstack([rgb, al * 255]).round().astype('uint8')
# (왼, 위, 오른, 아래, 바닥 가운데 x, 바닥 y)
CELL = [(0, 800, 640, 1280, 320, 1231), (256, 680, 387, 829, 321, 829)]  # 0 화로 기둥 · 1 불꽃 (시트의 문 · 월계관 · 조명탑은 판에 세워 보니 옆 칸을 가려 쓰지 않음)
sheet = Image.new('RGBA', (SIZE * N, SIZE * N))
for c, (x0, y0, x1, y1, cx, by) in enumerate(CELL):
    p = a[y0:y1, x0:x1].copy()
    if c == 0: p[:827 - y0, 256:387, 3] = 0  # 화로 불꽃
    im = Image.fromarray(p, 'RGBA').resize((round((x1 - x0) * Z), round((y1 - y0) * Z)), Image.LANCZOS)
    lay = Image.new('RGBA', (SIZE, SIZE)); X, Y = round(SIZE / 2 - (cx - x0) * Z), round(SIZE - 4 - (by - y0) * Z)
    if X < 0 or Y < 0: im = im.crop((max(0, -X), max(0, -Y), im.width, im.height)); X, Y = max(0, X), max(0, Y)
    lay.alpha_composite(im.crop((0, 0, min(im.width, SIZE - X), min(im.height, SIZE - Y))), (X, Y)); sheet.paste(lay, (c % N * SIZE, c // N * SIZE))
sheet.save(OUT, quality=88, method=6); print(sheet.size, os.path.getsize(OUT))
