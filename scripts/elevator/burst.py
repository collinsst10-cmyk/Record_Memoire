"""벽 · 난간에서 튀어나오는 사람(js/burst.js · js/hang.js) 그림 굽기
python3 scripts/elevator/burst.py 285-3.png assets/elevator/img/who/burst-wall.webp        장면 속 모습(286-2 는 burst-wall-b 이고 끝에 face 를 붙임, 287-2 는 burst-rail)
python3 scripts/elevator/burst.py near 286-2.png 287-2.png assets/elevator/img/hang/burst.webp   못 닫았을 때 석 장씩(문 앞 · 코앞 · 얼굴)
초록(벽 · 난간 자리)과 자홍(배경), 왼쪽 위 작은 글자만 빼고 1/4 로 줄인다. 자르거나 비틀지 않으므로 그림의 자리(0~1)가 코드의 자리와 같다."""
import sys
import numpy as np
from PIL import Image, ImageDraw
def key(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = ~(((g > r * 1.25 + 12) & (g > b * 1.25 + 12)) | ((r > g * 1.45 + 14) & (b > g * 1.45 + 14))); h, w = al.shape; al[:int(h * .09), :int(w * .1)] = False
    return a, al
def small(a, al, n):
    h, w = al.shape; c = (a * al[..., None]).reshape(h // n, n, w // n, n, 3).mean((1, 3)); m = al.reshape(h // n, n, w // n, n).mean((1, 3))
    o = np.dstack([c / np.maximum(m, .01)[..., None], (m >= .5) * 255.]); o[m < .5] = 0; return o, m
def face(a):
    """벽에서 나온 남자(286)의 얼굴을 손봄(코디네이터 2026-12-31): 작은 눈동자로 똑바로 이쪽을 봄 · 눈 둘레와 볼은 깊은 그늘 · 벽 가루 · 가는 핏줄기.
    그림의 점(4 x 4) 크기로만 칠함. 자리는 (220, 110)부터 센 점. 고친 그림과 피의 자리를 돌려줌(피만 빨강을 지킴)"""
    f = a[2::4, 2::4].copy(); X, Y = np.meshgrid(np.arange(512) - 220., np.arange(512) - 110.); pink = (f[..., 0] > f[..., 1] * 1.45 + 14) & (f[..., 2] > f[..., 1] * 1.45 + 14); R = np.random.default_rng(16)
    el = lambda x, y, w, h, r=0: np.hypot(((X - x) * np.cos(r) + (Y - y) * np.sin(r)) / w, ((Y - y) * np.cos(r) - (X - x) * np.sin(r)) / h); dip = lambda d, k: k * np.clip((1.35 - d) / .9, 0, 1) ** 1.2
    def paint(fn):          # 8배로 그린 뒤 줄여 가장자리를 부드럽게
        m = Image.new("L", (100 * 8, 110 * 8)); fn(ImageDraw.Draw(m), lambda L: [((x + .5) * 8, (y + .5 + 10) * 8) for x, y in L]); o = np.zeros((512, 512)); o[100:210, 220:320] = np.asarray(m.resize((100, 110), Image.BOX)) / 255.; return o[..., None]
    mix = lambda f, m, c: f * (1 - m) + np.asarray(c, float) * m
    k = 1 - np.maximum.reduce([dip(el(28, 24, 14, 9.5, .15), .93), dip(el(62.5, 30, 13.5, 9.5, .2), .93), dip(el(17, 54, 10, 24, -.25), .74), dip(el(65, 58, 9, 19, .5), .74), dip(el(38, 88, 34, 14), .55), dip(el(45, 57, 9, 5), .3)]); k = np.where(pink | (Y < -4), 1, k); f = f * k[..., None]
    for P, (px, py) in (([(20, 24), (24, 22.4), (29, 21.8), (33, 23), (36.5, 26.6), (31, 27.6), (25, 27)], (28.4, 24.6)), ([(53.5, 31), (57, 28.6), (62, 28), (66.5, 29.4), (70, 32.4), (64, 33.6), (57, 33)], (62.2, 30.7))):
        m = paint(lambda d, q: d.polygon(q(P), fill=255)); hi = 118 - 7.5 * np.abs(X - px) - 13 * np.clip(py + .6 - Y, 0, 3); f = mix(f, m, (hi.clip(26, 118)[..., None] * (1, .975, .91)))
        for r, c, w in ((2.7, (34, 33, 31), .92), (1.25, (2, 2, 2), 1)): f = mix(f, paint(lambda d, q: d.ellipse([*q([(px - r, py - r)])[0], *q([(px + r, py + r)])[0]], fill=255)) * m ** .5 * w, c)
        f = mix(f, paint(lambda d, q: d.line(q(P[:5]), fill=255, width=9)), (9, 9, 9))
    z = Image.fromarray((R.random((64, 64)) * 255).astype("uint8")).resize((512, 512), Image.BICUBIC); z = np.asarray(z) / 255.; near = np.maximum.reduce([1.35 - el(40, 6, 34, 14), 1.25 - el(60, 47, 15, 9, .4), 1.25 - el(22, 42, 11, 9), 1.2 - el(46, -16, 40, 13)]).clip(0, 1)
    n = np.where(pink | (a[2::4, 2::4].mean(2) < 6) & (Y > 2), 0, near * ((z > .56) * .2 + (R.random((512, 512)) < .3 * z) * .3)); n = np.where(k < .5, n * .3, n); f = mix(f, n[..., None], (128, 125, 118))          # 가루: 얼룩진 옅은 막과 알갱이
    lines = [([(39, -3), (39.6, 5), (41, 11), (42, 18), (40.6, 27), (39.4, 36), (36.5, 43), (32, 50), (30.5, 57), (31, 64), (30, 73)], 9), ([(37, 1), (38.4, 7), (41, 11)], 7), ([(57, 0), (58, 6), (61, 11), (60, 15)], 6), ([(41.6, 16), (44, 21), (45, 27)], 5)]
    B = paint(lambda d, q: [d.line(q(L), fill=255, width=w, joint="curve") for L, w in lines] + [d.ellipse([*q([(29, 71)])[0], *q([(31.2, 75)])[0]], fill=255), d.ellipse([*q([(38.2, 9)])[0], *q([(41.6, 13)])[0]], fill=255)]); l = (.45 + f.mean(2, keepdims=True) / 200).clip(.45, 1.15); f = mix(f, (B * 1.25).clip(0, 1), l * (128, 9, 7))
    o = a.copy(); D = (np.abs(f - a[2::4, 2::4]).max(2) > 1).repeat(4, 0).repeat(4, 1); o[D] = f.repeat(4, 0).repeat(4, 1)[D]; return o, (B[..., 0] > .12).repeat(4, 0).repeat(4, 1)
W, H = 268, 583
# 얼굴 가운데(그림의 0~1) · 칸마다 (배율, 얼굴이 놓일 자리 x y, 어두워지기 시작하는 y · 다 어두운 y)
NEAR = [((.51, .26), [(.3, 103, 190, 250, 420), (.6, 134, 235, 390, 580), (1.12, 134, 270, 640, 900)]), ((.497, .245), [(.3, 103, 190, 250, 390), (.6, 134, 235, 390, 580), (1.12, 134, 280, 640, 900)])]
def near(paths, out):
    S = Image.new("RGB", (W * 6, H), (4, 5, 5))
    for j, p in enumerate(paths):
        a, al = key(p); red = None; a, red = face(a) if j == 0 else (a, red); g = a.mean(2, keepdims=True); a = np.where(red[..., None], a, (g + (a - g) * .45) * .88) if j == 0 else (g + (a - g) * .45) * .88; e = al.copy(); e[2:-2, 2:-2] &= al[4:, 2:-2] & al[:-4, 2:-2] & al[2:-2, 4:] & al[2:-2, :-4]; al = e; im = Image.fromarray(np.dstack([a * al[..., None], al * 255.]).astype("uint8"), "RGBA"); (cx, cy), L = NEAR[j]
        for i, (s, x, y, d0, d1) in enumerate(L):
            n = round(im.width * s); q = im.convert("RGBa").resize((n, n), Image.LANCZOS).convert("RGBA"); c = Image.new("RGBA", (W, H), (4, 5, 5, 255)); t = Image.new("RGBA", (W, H)); t.paste(q, (round(x - cx * n), round(y - cy * n))); c.alpha_composite(t)
            v = np.asarray(c.convert("RGB")).astype(float); k = 1 - np.clip((np.arange(H) - d0) / (d1 - d0), 0, 1); v = 4 + (v - 4) * k[:, None, None]; S.paste(Image.fromarray(v.clip(0, 255).astype("uint8")), ((j * 3 + i) * W, 0))
    S.save(out, quality=90, method=6)
if sys.argv[1] == "near": near(sys.argv[2:4], sys.argv[4])
else:
    a, al = key(sys.argv[1]); a = face(a)[0] if "face" in sys.argv else a; o, m = small(a, al, al.shape[1] // 512); y, x = np.where(m >= .5)
    print("자리", [round(float(v), 3) for v in (x.min() / 512, y.min() / 512, x.max() / 512, y.max() / 512)]); Image.fromarray(o.clip(0, 255).astype("uint8"), "RGBA").save(sys.argv[2], lossless=True)
