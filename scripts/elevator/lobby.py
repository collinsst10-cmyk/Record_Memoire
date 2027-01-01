"""심야 승강기 — 1층 로비 그림(img/screen 의 dawn · fog)을 승강기 창밖에 보이는 복도 그림 여섯 장으로(콜린스 「1층에 도착하면 로비가 보여야」)
  python3 scripts/elevator/lobby.py   →  img/hall/h40t-0~5(새벽) · h41t-0~5(안개). 0~4 등 다섯, 5 = 열린 문 밖의 빛(등이 다 꺼져도 남음)"""
import os
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "img")
WALL, GAIN, TOP = 3.2, 1.75, 71                                  # 벽선(stage.js HALLS 와 같게) · 밝기 · 위에서 자르는 점(소실점이 42% 에 오게)
for src, name in (("dawn", "h40t-"), ("fog", "h41t-")):
    im = Image.open(f"{D}/screen/{src}.webp").convert("RGB"); im = im.crop((0, TOP, im.width, im.height)); im = im.resize((round(im.width * 1080 / im.height), 1080), Image.LANCZOS)
    a = (np.asarray(im).astype(np.float32) / 255) ** 2.2; h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; x, y = (X + .5) / w, (Y + .5) / h
    dx = np.abs(x - .5) * 2 / WALL; dy = y - .42; s = 1.57 / .58; k = np.clip(np.maximum.reduce([dx, dy * s / 1.5, -dy * s / 1.58]), .02, 1.6); depth = 1.9 / k - 1.9
    LY, BASE = [1.9, 5.1, 8.3, 11.5, 14.7], [.62, .95, .8, .9, .7]; g = np.stack([1 / (1 + ((depth - v) / 1.9) ** 2) for v in LY]); g /= g.sum(0)
    soft = lambda v, lo, hi, e: np.clip((v - lo) / e + .5, 0, 1) * np.clip((hi - v) / e + .5, 0, 1)
    m = soft(x, .30, .70, .012) * soft(y, .343, .527, .012); m = np.maximum(m, .55 * np.exp(-((x - .5) / .2) ** 2) * np.clip((y - .525) / .01, 0, 1) * np.exp(-np.clip(y - .53, 0, 1) / .07))      # 문 밖 · 바닥에 번진 빛
    save = lambda v, i: Image.fromarray((np.sqrt(np.clip(v, 0, 1)) * 255).round().astype(np.uint8)).save(f"{D}/hall/{name}{i}.webp", quality=90, method=6)
    c = np.minimum(a * GAIN, 1.45) * (1 - m)[..., None]
    for i in range(5): save(c * (g[i] / BASE[i] / .92)[..., None], i)
    save(a * GAIN * m[..., None] / 1.1, 5); print(name, im.size, round(w / h, 4))
