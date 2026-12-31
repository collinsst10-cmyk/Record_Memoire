"""심야 승강기 — 165 달려오는 문 것 → img/who/bite-4 · bite-5(캐릭터팀 7). 모양은 그대로 두고 빛깔만 고침:
윤곽선 누르기, 손은 잿빛, 피는 거의 검게, 이빨은 그늘에, 얼굴과 손만 밝게. python3 runner.py 165-1.png 결과폴더 [참고그림.png]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float32); a[:120, :160] = a[200, 200]
H, W = a.shape[:2]; y, x = np.mgrid[:H, :W].astype(np.float32)
ss = lambda p, q, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - p) / (q - p), 0, 1))
def noise(seed, base):
    n = np.random.default_rng(seed).standard_normal((H // 4, W // 4)); o = sum(k * (lambda g: g / g.std())(nd.gaussian_filter(n, base / f)) for f, k in ((1, .6), (2.3, .3)))
    return np.clip(.5 + .3 * nd.zoom(o, 4, order=1), 0, 1)
r, g, b = a[..., 0], a[..., 1], a[..., 2]; mag = np.minimum(r, b) - g
fg = nd.binary_opening(mag < 60, iterations=2); fg = nd.binary_erosion(fg, iterations=5)                       # 테두리 선 깎기
lab, n = nd.label(fg); fg = lab == 1 + np.argmax(nd.sum(fg, lab, range(1, n + 1))); al = nd.gaussian_filter(fg.astype(np.float32), 1.5)
L = (.3 * r + .59 * g + .11 * b) / 255; idx = nd.distance_transform_edt(~fg, return_distances=False, return_indices=True); L = L[idx[0], idx[1]]
red = ss(1.7, 2.6, r / np.maximum(g, 1)) * ss(30, 60, r); red = nd.gaussian_filter(red[idx[0], idx[1]], 2)
ell = lambda cx, cy, rx, ry, an=0., lo=.85, hi=1.1: (lambda X, Y: 1 - ss(lo, hi, np.hypot((X * np.cos(an) + Y * np.sin(an)) / rx, (-X * np.sin(an) + Y * np.cos(an)) / ry)))(x - cx, y - cy)
TA = -.30; F = ell(684, 575, 150, 215, TA)
soft = nd.grey_closing(L, size=(13, 13)); soft = nd.gaussian_filter(soft, 2)                                     # 가는 검은 선이 메워진 밝기
warm = ss(1.25, 1.55, r / np.maximum(b, 1))[idx[0], idx[1]]; warm = nd.gaussian_filter(nd.grey_closing(warm, size=(15, 15)), 3)
HA = np.maximum(ell(1300, 440, 300, 330, 0, .9, 1.05), ell(250, 1120, 185, 175, 0, .9, 1.05)) * warm * (1 - F); FT = ell(900, 2225, 110, 140) * warm
N1, N2 = noise(1, 9), noise(4, 22)
Lh = soft * .72 + L * .28; Lc = soft * .6 + L * .4
cloth = Lc ** 1.35 * .62 * (1 - .45 * ss(.5, .8, N2)) * (1 - .45 * ss(900, 1900, y))
hand = Lh ** 1.45 * .74 * (1 - .35 * ss(.5, .75, N1)) * (1 - .3 * ss(560, 760, y) * (x > 1000))
half = 1 - .62 * (1 - ss(-95, 30, (x - 684) * np.cos(TA) + (y - 575) * np.sin(TA)))                               # 멀쩡한 반쪽은 어둠에
face = L ** 1.35 * 1.6 * half * (1 - .3 * ss(.55, .78, N1))
mouth = ell(716, 668, 100, 52, TA, .55, 1.25); face = face * (1 - .62 * mouth); low = ell(735, 700, 110, 60, TA, .5, 1.2); face = face * (1 - .35 * low)
k = cloth * (1 - F) * (1 - HA) + face * F + hand * HA * (1 - F) + soft ** 1.4 * .3 * FT
for ex, ey, q in ((604, 560, 1), (722, 522, 1)):                                                                  # 눈구멍을 깊게
    d = np.hypot(x - ex, (y - ey) * np.where(y > ey, .85, 1.25)); k = k * (1 - .96 * (1 - ss(20, 36, d)))
k = k * (1 - .72 * red); G = np.maximum(L * 255, 8)[..., None]; hue = np.clip(a[idx[0], idx[1]] / G, .5, 1.6); hue = 1 + (hue - 1) * (.34 - .16 * HA[..., None])
tint = hue * np.stack([.98 + .16 * red, 1.02 - .2 * red, .98 - .14 * red], -1)      # 원래 빛깔은 조금만 남김
c = np.clip(k[..., None] * 255 * tint + np.array([5, 6, 5]), 0, 255)
c = np.where(c > 110, 110 + 62 * (1 - np.exp(-(c - 110) / 62)), c)                                                    # 가장 밝은 곳이 하얗게 뜨지 않게
for nme, m in (("얼굴", (F > .9)), ("손", HA > .8), ("옷", fg & (F < .05) & (HA < .05))): v = c[..., 1][m & fg]; print(nme, v.mean().round(1), np.percentile(v, 95).round(1))
ys, xs = np.where(fg); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; h = 640; s = h / (y1 - y0); w = round((x1 - x0) * s)
p = np.dstack([c * al[..., None], al * 255])[y0:y1, x0:x1]
q = np.dstack([np.asarray(Image.fromarray(p[..., i]).resize((w, h), Image.BOX)) for i in range(4)]); A = q[..., 3:] / 255
q[..., :3] = q[..., :3] / np.maximum(A, .02); im = Image.fromarray(np.clip(q, 0, 255).round().astype(np.uint8), "RGBA")
if len(sys.argv) > 3: Image.fromarray((c * al[..., None] + np.array([255, 0, 255]) * (1 - al[..., None])).round().astype(np.uint8)).save(sys.argv[3])          # 나머지 그림에 붙일 참고 그림
im.save(f"{out}/bite-4.webp", quality=92); im.transpose(Image.FLIP_LEFT_RIGHT).save(f"{out}/bite-5.webp", quality=92)
print(w, h, "얼굴 가운데", round((684 - x0) * s / w, 3), round((575 - y0) * s / h, 3), "몸 가운데", round((870 - x0) * s / w, 3))
