"""심야 승강기 — 복도 그림 한 장(소실점 가로 가운데 · 위에서 42%)을 등마다의 그림 여섯 장으로 나눔
  python3 scripts/elevator/hall.py <복도.png> <이름> <벽선 A> [밝기]   →  assets/elevator/img/hall/이름0~5.webp
  0~4 = 앞에서부터 등 다섯, 5 = 먼 끝의 초록 불빛. 다섯을 모두 켜면 원래 그림이 됨(값은 js/stage.js 의 밝기 식을 거꾸로 푼 것)
  벽 · 등의 자리는 js/stage.js 의 HALLS 에 적음"""
import sys, os
import numpy as np
from PIL import Image
src, name = sys.argv[1], sys.argv[2]; HZ, WALL, GAIN = .42, float(sys.argv[3]), float(sys.argv[4]) if len(sys.argv) > 4 else 1.45
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "img", "hall")
im = Image.open(src).convert("RGB"); a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]
Y, X = np.mgrid[0:h, 0:w]; dx = np.abs((X + .5) / w - .5) * 2 / WALL; dy = (Y + .5) / h - HZ; s = 1.57 / (1 - HZ)
k = np.clip(np.maximum.reduce([dx, dy * s / 1.5, -dy * s / 1.58]), .02, 1.6); depth = 1.9 / k - 1.9                 # 점마다의 깊이(m)
LY, BASE = [1.9, 5.1, 8.3, 11.5, 14.7], [.62, .95, .8, .9, .7]
g = np.stack([1 / (1 + ((depth - y) / 1.9) ** 2) for y in LY]); g /= g.sum(0)
c = np.minimum(a ** 2.2 * GAIN, 1.45)
for i in range(5):
    v = c * (g[i] / BASE[i] / .92)[..., None]; Image.fromarray((np.sqrt(np.clip(v, 0, 1)) * 255).round().astype(np.uint8)).save(f"{OUT}/{name}{i}.webp", quality=88, method=6)
far = np.clip((depth - 6) / 9, 0, 1)[..., None]; r = np.exp(-((dx * WALL / .16) ** 2 + (dy / .13) ** 2))[..., None]
v = (c * .5 + .012) * far * np.array([.35, 1, .6]) + r * np.array([.012, .05, .03]); Image.fromarray((np.sqrt(np.clip(v, 0, 1)) * 255).round().astype(np.uint8)).save(f"{OUT}/{name}5.webp", quality=88, method=6)
