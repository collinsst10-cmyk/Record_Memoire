"""CREW MARBLE — 공포맵 순서 카드 화면의 바닥(빈 교실 타일 바닥 · 분필 동그라미 · 형광등 빛 한 줄기) → board/hz-floor.webp
사용: python3 scripts/marble/hzfloor.py (Pillow · numpy). 임시 그림 — 사용자 그림이 오면 같은 이름으로 바꿈
"""
import math, pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
random.seed(6); rs = np.random.RandomState(6); W, H, S = 1920, 1080, 120
def noise(k, blur): return np.asarray(Image.fromarray((rs.rand(H // k + 1, W // k + 1) * 255).astype("uint8")).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur)), float) / 255
im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
for y in range(-1, H // S + 1):
    for x in range(W // S + 1):
        v = random.randint(-6, 6) + (5 if (x + y) % 2 else 0); d.rectangle([x * S, y * S + 60, x * S + S, y * S + 60 + S], (58 + v, 74 + v, 76 + v))
def line(p, c, w):  # 손으로 그은 떨리는 선
    d.line([(x + random.uniform(-1.5, 1.5), y + random.uniform(-1.5, 1.5)) for x, y in p], c, w, joint="curve")
for x in range(0, W + 1, S): line([(x, y) for y in range(0, H + 1, 30)], (22, 31, 33), 5)
for y in range(60, H, S): line([(x, y) for x in range(0, W + 1, 30)], (22, 31, 33), 5)
for cx, cy in ((250, 210), (1620, 830), (1390, 130), (420, 940)):  # 금 간 타일
    for _ in range(4):
        a = random.uniform(0, 6.28); p = [(cx, cy)]
        for _ in range(7): a += random.uniform(-.6, .6); p.append((p[-1][0] + 20 * math.cos(a), p[-1][1] + 20 * math.sin(a)))
        line(p, (20, 28, 30), 3)
a = np.asarray(im, float); g = noise(60, 30) * .6 + noise(14, 6) * .4; a *= (.62 + .75 * g)[..., None]
chalk = Image.new("L", (W, H)); c = ImageDraw.Draw(chalk); X, Y = W / 2, H / 2 + 30
for r in (455, 437, 250):
    for _ in range(3):
        o = random.uniform(0, 6.28); c.line([(X + (r + 4 * math.sin(3 * t + o) + random.uniform(-2, 2)) * math.cos(t), Y + (r + 4 * math.sin(2 * t + o) + random.uniform(-2, 2)) * math.sin(t)) for t in np.linspace(o, o + 6.1, 260)], 210, 3)
for k in range(6):  # 여섯 사람 자리
    t = math.radians(60 * k - 90); c.line([(X + r * math.cos(t) + random.uniform(-3, 3), Y + r * math.sin(t) + random.uniform(-3, 3)) for r in range(250, 440, 20)], 190, 4)
    x, y = X + 500 * math.cos(t), Y + 500 * math.sin(t)
    for _ in range(4 if k != 4 else 1): c.line([(x - 16 + random.randint(0, 32), y - 20), (x - 16 + random.randint(0, 32), y + 20)], 200, 4)
m = np.asarray(chalk.filter(ImageFilter.GaussianBlur(.8)), float) / 255 * np.clip((noise(4, 1.5) - .36) * 4, 0, 1); a = a * (1 - .8 * m[..., None]) + np.array([214, 222, 212]) * .8 * m[..., None]
yy, xx = np.mgrid[:H, :W]; lx = np.abs((xx - W * .5) - (yy - H * .5) * .35) / W; light = .34 + 1.05 * np.exp(-(lx / .2) ** 2); vig = 1 - .6 * np.clip(np.hypot((xx - X) / W, (yy - Y) / H) * 1.5 - .25, 0, 1)
a = a * (light * vig)[..., None] * np.array([.95, 1.03, .98])
Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(pathlib.Path(__file__).resolve().parents[2] / "assets/marble/board/hz-floor.webp", quality=78, method=6)
