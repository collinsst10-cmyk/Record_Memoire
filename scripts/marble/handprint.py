"""공포맵에서 땅을 산 순간 카드에 찍히는 손자국(art/casefile/hand.webp): 흰 그림 + 투명. 색은 css/claim.css 가 주인 색으로 입힘
사용: python3 scripts/marble/handprint.py"""
import pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H = 1040, 1400; rs = np.random.default_rng(44); Y, X = np.mgrid[0:H, 0:W].astype(float); S = np.full((H, W), 1e3)
wob = lambda s: (lambda n: n / n.std())(nd.gaussian_filter(rs.standard_normal((H, W)), s))
dx, dy = wob(26) * 7 + wob(9) * 2.4, wob(26) * 7 + wob(9) * 2.4; X2, Y2 = X + dx, Y + dy
def pad(x, y, a, b, r, k=1.):  # 가운데 x · y, 반지름 a(너비) · b(길이), 기울기 r 도
    global S; t = np.deg2rad(r); u, v = (X2 - x) * np.cos(t) + (Y2 - y) * np.sin(t), -(X2 - x) * np.sin(t) + (Y2 - y) * np.cos(t); S = np.minimum(S, (np.sqrt((u / a) ** 2 + (v / b) ** 2) - 1) * min(a, b) * k)
# 손가락마다 마디 셋: 끝이 둥글고 마디 사이는 살짝 끊김
for bx, by, r, L, w in ((252, 700, -17, 390, 50), (428, 632, -5, 480, 54), (592, 642, 5, 450, 52), (752, 728, 17, 340, 44)):
    t = np.deg2rad(r); d = np.array([np.sin(t), -np.cos(t)])
    for f, a, b in ((.18, 1.0, .19), (.52, .93, .165), (.86, 1.06, .17)): p = np.array([bx, by]) + d * L * f; pad(p[0], p[1], w * a, L * b, r)
for f, a, b in ((.2, 66, 120), (.78, 62, 98)): t = np.deg2rad(52); p = np.array([745, 1030]) + np.array([np.sin(t), -np.cos(t)]) * 330 * f; pad(p[0], p[1], a, b, 52)
pad(640, 1100, 135, 205, 20); pad(345, 1075, 118, 215, -8); pad(500, 800, 262, 92, 2); pad(480, 1215, 190, 95, 0); pad(490, 980, 170, 150, 0, .8)
e = -S / 9 + .5; ink = np.clip(e, 0, 1)
g = wob(3) * .55 + wob(11) * .7 + wob(1.1) * .35; deep = np.clip(-S / 60, 0, 1); ink *= np.clip(1.25 - deep * .55 + g * .34, 0, 1)   # 눌린 가장자리는 진하고 가운데는 성김
lines = np.abs(np.sin((Y2 * .9 + X2 * .25) / 7.5 + wob(40) * 1.4)); ink *= np.where(deep > .12, (.86 + .14 * np.clip(lines * 1.7, 0, 1)), 1)  # 손금 결
for x, y0, L, w in ((300, 1190, 170, 8), (486, 1270, 118, 10), (612, 1240, 150, 7)):  # 흘러내린 줄
    yy = np.clip((Y - y0) / L, 0, 1); cx = x + np.sin(Y / 60 + x) * 4; rad = w * (1 - .45 * yy); on = (Y >= y0) & (Y <= y0 + L); ink = np.maximum(ink, np.where(on, np.clip((rad - np.abs(X - cx)) / 2 + .5, 0, 1) * .95, 0)); ink = np.maximum(ink, np.clip((w * 1.25 - np.hypot(X - cx, (Y - y0 - L) * .8)) / 2 + .5, 0, 1) * .95)
for _ in range(46):  # 튄 방울
    a = rs.uniform(0, 2 * np.pi); q = rs.uniform(430, 640); r = rs.exponential(4.5) + 1.5; ink = np.maximum(ink, np.clip(r - np.hypot(X - 500 - np.cos(a) * q * .78, Y - 760 - np.sin(a) * q), 0, 1) * .85)
im = np.zeros((H, W, 4), 'u1'); im[..., :3] = 255; im[..., 3] = (ink * 255).clip(0, 255)
p = pathlib.Path(__file__).resolve().parents[2] / "assets/marble/art/casefile/hand.webp"; Image.fromarray(im, "RGBA").resize((520, 700), Image.LANCZOS).save(p, quality=82, method=6); print(p.stat().st_size // 1024, "KB")
