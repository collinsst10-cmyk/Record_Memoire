"""CREW MARBLE — 화면 전환 구름을 사용자 그림 원본(하늘)에서 구움
쓰기: python3 -I scripts/marble/clouds.py <원본 폴더(sky-v1.png)>
  sky-v1.png 의 구름 세 덩이를 색의 옅음으로 떼어 effects/cloud-{0..2}.webp (잘린 가장자리는 부드럽게 흐림)
"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parents[2] / "assets/marble"
find = lambda n: next(p for p in [SRC / n, SRC.parent / "background" / n] if p.exists())
# 자를 자리(가로 2000 기준), 흐릴 쪽 l r b
CUT = [((0, 270, 475, 572), "lbt"), ((225, 842, 850, 1125), "lbt"), ((1385, 745, 2000, 1125), "rbt")]
sky = Image.open(find("sky-v1.png")).convert("RGB"); k = sky.width / 2000
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for n, (box, soft) in enumerate(CUT):
    im = sky.crop([round(v * k) for v in box]); im = im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); lo, hi = a.min(2), a.max(2)
    al = step(lo, 120, 196) * step(lo / hi, .6, .8); h, w = al.shape
    al = np.asarray(Image.fromarray((al * 255).astype("uint8")).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    solid = np.asarray(Image.fromarray(al).resize((w // 4, h // 4), Image.BOX)) > .4; seen = np.zeros_like(solid); seen[h // 8, w // 8] = True  # 가운데 덩이와 이어진 구름만 남김(오로라 · 옆 구름 조각 빼기)
    while True:
        g = np.asarray(Image.fromarray(seen).convert("L").filter(ImageFilter.MaxFilter(3))) > 0
        g &= solid
        if (g == seen).all(): break
        seen = g
    al = al * (np.asarray(Image.fromarray((seen * 255).astype("uint8")).resize((w, h)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))) / 255)
    x, y = np.linspace(0, 1, w)[None], np.linspace(0, 1, h)[:, None]
    if "l" in soft: al = al * step(x, 0, .2)
    if "r" in soft: al = al * step(1 - x, 0, .2)
    if "t" in soft: al = al * step(y, 0, .1)
    if "b" in soft: al = al * step(1 - y, 0, .3)
    lum = np.clip(a * 1.02 + (1 - al[..., None]) * (250 - a) * .9, 0, 255)  # 옅은 가장자리에 하늘빛이 남지 않게
    Image.fromarray(np.dstack([lum, al * 255]).astype("uint8")).save(OUT / f"effects/cloud-{n}.webp", quality=80, method=6)
