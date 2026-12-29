"""황금찬스 깨기 그림(사용자 제작 2026-12-29)을 게임용으로 다듬음 → assets/marble/effects/
  gold-crack.webp  세 칸 세로 띠: 한 번 · 두 번 · 세 번 두드린 만큼 금이 번진 모습(앞의 두 칸은 금만 남기고 투명)
  gold-glow.webp   금 사이로 새는 빛(더하기로 겹침)
  gold-shards.webp 조각 16개(4 × 4)
사용: python3 scripts/marble/goldart.py <originals 폴더>   (Pillow · numpy · scipy)"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1].rstrip("/"), "assets/marble/effects/"
W, H = 480, 720
crack = Image.open(f"{src}/back-gold-crack-v1.png").convert("RGB").resize((W, H), Image.LANCZOS)
base = Image.open("assets/marble/chance/back-gold/art.webp").convert("RGB").resize((W, H), Image.LANCZOS)
c, b = np.asarray(crack, float), np.asarray(base, float)
lum = lambda a: a @ [.3, .59, .11]
dif = np.abs(lum(c) - lum(nd.gaussian_filter(b, (1, 1, 0))))
y, x = np.mgrid[0:H, 0:W]
dx, dy = x / W - .5, y / W - .735                      # 금이 시작된 자리
r, ang = np.hypot(dx, dy), np.arctan2(dy, dx)
dark = (lum(c) < 118) & (dif > 26)                      # 금의 어두운 속
lite = (lum(c) > 225) & (dif > 40)                      # 금 속의 빛
core = nd.binary_opening(dark, iterations=1) | dark & (nd.uniform_filter(dark.astype(float), 7) > .2)
lab, n = nd.label(nd.binary_dilation(core | lite, iterations=2))
size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
net = np.isin(lab, 1 + np.where(size > 260)[0])
wide = nd.binary_dilation(net, iterations=2)
deep = nd.distance_transform_edt(wide)                  # 굵은 금일수록 멀리까지 먼저 갈라짐 → 끝이 가늘어짐
wave = .07 * np.sin(ang * 3 + 1) + .05 * np.sin(ang * 5 + 2.2)
edge = np.clip(nd.gaussian_filter(wide.astype(float), 1.1) * 1.5, 0, 1)
sheet = Image.new("RGBA", (W, H * 3))
for k, (T, hub) in enumerate(((.30, .13), (.60, .24))):
    a = np.clip((T + wave - r + deep * .014) / .035, 0, 1) * edge
    a = np.maximum(a, np.clip((hub + wave * .4 - r) / .03, 0, 1))
    part, _ = nd.label(a > .25)                         # 가운데와 떨어져 떠 있는 부스러기는 지움
    a = a * nd.binary_dilation(part == part[int(H * .49), W // 2], iterations=2)
    sheet.paste(Image.fromarray(np.dstack([c, a * 255]).astype("uint8"), "RGBA"), (0, H * k))
sheet.paste(crack.convert("RGBA"), (0, H * 2))
sheet.save(out + "gold-crack.webp", quality=86, method=6)
line = np.clip(nd.gaussian_filter((net & (dark | lite)).astype(float), 1.4) * 1.6, 0, 1)
glow = np.clip(line + nd.gaussian_filter(line, 9) * 1.5, 0, 1)[..., None]
col = np.array([255, 178, 46]) * (1 - line[..., None]) + np.array([255, 246, 205]) * line[..., None]
Image.fromarray(np.dstack([col, glow * 255]).astype("uint8"), "RGBA").save(out + "gold-glow.webp", quality=80, method=6)
Image.open(f"{src}/gold-shards-v1.png").convert("RGBA").resize((960, 960), Image.LANCZOS).save(out + "gold-shards.webp", quality=88, method=6)
# 카드를 치라는 표시: 동그라미 안의 TAP · 톡톡 치는 손(사용자 그림)
for name, box, size in (("tap-ring-v1", (100, 100, 1180, 1180), 480), ("tap-hand-v1", (190, 150, 1200, 1160), 320)):
    Image.open(f"{src}/{name}.png").convert("RGBA").crop(box).resize((size, size), Image.LANCZOS).save(out + name[:-3] + ".webp", quality=90, method=6)
