"""CREW MARBLE — 사용자가 만든 게임판 받침(남색 + 금테)을 게임용으로 굽기
쓰는 법: python3 scripts/marble/tableart.py table-base-v1.png   (원본은 프로젝트 파일 crew-marble/assets/originals, 2720x1530)
결과: board/base.webp. 회색 바탕을 떼고 부드러운 그림자를 붙임, 파란 윗면만 게임판의 남색에 맞춰 짙게(금테는 그대로)
원본의 자리: 한가운데 (1360, 733), 한 칸 89.25px, 가운데에서 변까지 9.35칸, 옆면 .62칸 — assets.js 의 base 와 같음
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/board/base.webp')
CX, CY, U, E, TH, R, S = 1360, 733.1, 89.25, 9.35, .62, 1.1, 3; KX = .5 ** .5; KY = KX * np.sin(np.radians(35))
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size; a = np.asarray(im).astype(float)
def shape(e, zs):  # 모서리가 둥근 마름모를 위에서 아래로 겹쳐 옆면까지
    m = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(m); P = [(-e, -e), (-e, e), (e, e), (e, -e)]; pts = []
    for i, p in enumerate(P):
        n, b = P[(i + 1) % 4], P[(i + 3) % 4]; A, B = [tuple(p[k] + (q[k] - p[k]) * R / (2 * e) for k in (0, 1)) for q in (b, n)]
        for t in np.linspace(0, 1, 24): pts.append(tuple((1 - t) ** 2 * A[k] + 2 * t * (1 - t) * p[k] + t * t * B[k] for k in (0, 1)))
    for z in zs: d.polygon([((CX + (x + y) * KX * U) * S, (CY + (x - y) * KY * U + z * U) * S) for x, y in pts], fill=255)
    return m.resize((W, H), Image.LANCZOS)
cut = np.asarray(shape(E - .012, np.arange(0, TH - .02, .01))).astype(float) / 255
blue = np.clip((a[..., 2] - a[..., 0] - 20) / 45, 0, 1)[..., None]; a = a * (1 - blue) + a * np.array([.74, .74, .77]) * blue
lum = np.clip((np.asarray(shape(E, [TH + .75]).filter(ImageFilter.GaussianBlur(34))).astype(float) / 255) * .5, 0, 1)
al = cut + lum * (1 - cut); rgb = (a * cut[..., None] + np.array([8, 34, 66]) * (lum * (1 - cut))[..., None]) / np.maximum(al, 1e-3)[..., None]
Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'), 'RGBA').save(OUT, quality=88, alpha_quality=90, method=6); print(os.path.getsize(OUT))

# 다 모은 색의 금빛 테두리(사용자 그림 frame-oly-gold-v1.png 의 오른쪽 틀): python3 scripts/marble/tableart.py table-base-v1.png frame-oly-gold-v1.png
if len(sys.argv) > 2:
    f = Image.open(sys.argv[2]).convert('RGB').crop((731, 75, 1067, 646)); w, h = f.size; k = 4
    def rr(b, r): m = Image.new('L', (w * k, h * k)); ImageDraw.Draw(m).rounded_rectangle([v * k for v in b], r * k, fill=255); return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(float)
    al = rr((1, 1, w - 2, h - 2), 26) - rr((37, 37, w - 38, h - 38), 18)
    Image.fromarray(np.dstack([np.asarray(f), al.clip(0, 255)]).astype('uint8'), 'RGBA').resize((240, 360), Image.LANCZOS).save(OUT.replace('base.webp', 'set-frame.webp'), quality=88, method=6)
