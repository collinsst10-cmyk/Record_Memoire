"""심야 승강기 — 문 것의 그림 163 · 164 · 165 → img/who/bite-0~5(캐릭터팀 7). 모양은 비틀지 않고 빛깔만 정해진 그림체(characters/그림체2-여섯사람.png)로:
윤곽선을 깎고, 얼굴과 손만 밝게, 옷은 어둡게, 피만 빨갛게, 굵은 점과 딱 끊기는 명암. python3 bite.py 그림폴더 결과폴더 [점검.png]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, OUT = sys.argv[1:3]
ss = lambda p, q, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - p) / (q - p), 0, 1))
LV = np.array([7, 13, 20, 28, 38, 49, 62, 76, 91, 107, 125, 145.])
def noise(H, W, seed, base):
    n = np.random.default_rng(seed).standard_normal((H // 4 + 1, W // 4 + 1)); o = sum(k * (lambda g: g / g.std())(nd.gaussian_filter(n, base / f)) for f, k in ((1, .6), (2.3, .3)))
    return np.clip(.5 + .3 * nd.zoom(o, 4, order=1), 0, 1)[:H, :W]
def ell(x, y, cx, cy, rx, ry, an=0., lo=.85, hi=1.1): X, Y = x - cx, y - cy; return 1 - ss(lo, hi, np.hypot((X * np.cos(an) + Y * np.sin(an)) / rx, (-X * np.sin(an) + Y * np.cos(an)) / ry))
def cut(p, box=None, k=1):          # box 여러 사람 그림에서 한 사람만 · k 키우는 배수(작은 그림도 같은 숫자로 다듬게)
    im = Image.open(p).convert("RGB"); im = im.crop(box) if box else im; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k != 1 else im
    a = np.asarray(im).astype(np.float32).copy(); a[:130, :170] = a[200, 5] if not box else a[:130, :170]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = nd.binary_erosion(nd.binary_opening(np.minimum(r, b) - g < 60, iterations=2), iterations=6); l, n = nd.label(fg); s = nd.sum(fg, l, range(1, n + 1)); fg = np.isin(l, 1 + np.where(s > s.max() * .002)[0])
    i = nd.distance_transform_edt(~fg, return_distances=False, return_indices=True); return a[i[0], i[1]], fg
def tone(a, fg, c):
    """c: faces [가로, 세로, 반지름 둘, 기울기, 밝기, 어두운 쪽 비율(-1 왼쪽 ~ 1 오른쪽), 눈구멍들, 입] · hands [가로, 세로, 반지름 둘, 밝기] · cloth · low(아래로 갈수록 어두워지는 두 높이)"""
    H, W = fg.shape; y, x = np.mgrid[:H, :W].astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]; L = (.3 * r + .59 * g + .11 * b) / 255
    big = nd.gaussian_filter(nd.grey_closing(L, size=(13, 13)), 3); warm = nd.gaussian_filter(ss(1.2, 1.5, r / np.maximum(b, 1)), 4)
    q = r / np.maximum(np.maximum(g, b), 8); red = nd.gaussian_filter(ss(1.5, 2., q) * ss(30, 52, r) * nd.binary_opening((r > 30) & (q > 1.5)), 1.5); z0 = np.zeros((H, W), bool)
    for bx0, by0, bx1, by1 in c.get("blood", []): z0[by0:by1, bx0:bx1] = True          # 피가 있는 네모 자리(손가락이 붉어지지 않게)
    red = red * z0
    N1, N2 = noise(H, W, 1, 9), noise(H, W, 4, 22); k = (big * .7 + L * .3) ** 1.3 * c.get("cloth", .6) * (1 - .4 * ss(.5, .8, N2)) * (1 - .5 * ss(*c["low"], y)); part = np.zeros_like(k)
    for hx, hy, rx, ry, v, *cool in c["hands"]:
        m = ell(x, y, hx, hy, rx, ry, 0, .9, 1.05) * (ss(.2, .42, big) if cool else warm); q = big * .6 + L * .4; hi = np.percentile(q[(m > .5) & fg], 95); k = k * (1 - m) + (q / hi) ** 1.5 * v / 255 * (1 - .3 * ss(.5, .75, N1)) * m; part = np.maximum(part, m)
    for fx, fy, rx, ry, an, v, side, eyes, mouth in c["faces"]:
        m = ell(x, y, fx, fy, rx, ry, an); u = ((x - fx) * np.cos(an) + (y - fy) * np.sin(an)) / rx * (1 if side > 0 else -1); hi = np.percentile(L[(m > .9) & fg], 95); f = np.clip(L / hi, 0, 1.15) ** 1.6 * v / 255 * (1 - abs(side) * ss(-.25, .75, u)) * (1 - .22 * ss(.55, .78, N1)); f = np.where(L < .13, L * .6, f)
        for mx, my, qx, qy in mouth: f = f * (1 - .5 * ell(x, y, mx, my, qx, qy, an, .55, 1.25))
        for ex, ey, er in eyes: f = f * (1 - .97 * (1 - ss(er * .55, er, np.hypot(x - ex, (y - ey) * np.where(y > ey, .85, 1.25)))))
        k = k * (1 - m) + f * m; part = part * (1 - m)
    hue = np.clip(a / np.maximum(L * 255, 12)[..., None], .5, 1.6) - 1; o = k[..., None] * 255 * (1 + hue * .12) * np.array([1.03, 1., .93]) + np.array([5, 5.5, 5])
    v = np.clip((r - 40) / 130, 0, 1); return o * (1 - red[..., None]) + np.stack([30 + 150 * v, 3 + 14 * v, 4 + 12 * v], -1) * red[..., None], red
def save(name, o, fg, red, D, flip=None, dbg=[]):
    ys, xs = np.where(fg); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; w = round((x1 - x0) * D / (y1 - y0)); d = lambda v: np.asarray(Image.fromarray(v[y0:y1, x0:x1].astype(np.float32)).resize((w, D), Image.BOX))
    al = d(fg * 1.); p = np.dstack([d(o[..., i] * fg) for i in range(3)]) / np.maximum(al, .05)[..., None]; R = d(red * fg) / np.maximum(al, .05); l = p @ np.array([.3, .59, .11]); u = np.clip(l + (l - nd.gaussian_filter(l, 1.1)) * .8, 5, 150)
    q = LV[np.abs(u[..., None] - LV).argmin(-1)]; lone = sum((np.roll(q, s, (0, 1)) == q).astype(int) for s in ((0, 1), (0, -1), (1, 0), (-1, 0))) == 0; q = np.where(lone, nd.median_filter(q, 3), q); z = p * (q / np.maximum(l, 3))[..., None]; z = np.where((R > .4)[..., None], p, z)
    im = Image.fromarray(np.dstack([np.clip(z, 0, 255), (al > .5) * 255.]).round().astype(np.uint8), "RGBA").resize((w * 2, D * 2), 0); im.save(f"{OUT}/{name}.webp", lossless=True, quality=90, method=6); print(name, im.size, "폭/높이", round(w / D, 3)); dbg.append(im)
    if flip: im.transpose(Image.FLIP_LEFT_RIGHT).save(f"{OUT}/{flip}.webp", lossless=True, quality=90, method=6)
    return dbg
# 165 달려옴
a, fg = cut(f"{SRC}/165-1.png"); T = -.30
o, r = tone(a, fg, dict(low=(900, 1900), cloth=.85, blood=[(600, 590, 960, 1100)], faces=[(684, 575, 150, 215, T, 120, -.6, [(604, 560, 46), (722, 522, 46)], [(716, 668, 100, 52)])], hands=[(1300, 440, 300, 330, 78), (250, 1120, 185, 175, 70), (900, 2225, 110, 140, 34)])); save("bite-4", o, fg, r, 320, "bite-5")
# 163 매달려 묾: 주민의 얼굴과 손은 살빛이 남게, 문 것의 얼굴이 가장 밝게
a, fg = cut(f"{SRC}/163-4.png")
o, r = tone(a, fg, dict(low=(1000, 1900), cloth=.95, blood=[(640, 600, 1000, 1000)], faces=[(598, 520, 118, 165, -.32, 92, -.35, [], []), (820, 590, 112, 135, .1, 125, .5, [(808, 595, 40)], [])], hands=[(330, 290, 150, 175, 88), (610, 920, 180, 130, 88, 1), (1270, 840, 60, 110, 45), (1500, 1770, 90, 160, 40)])); save("bite-1", o, fg, r, 320)
# 164 고개를 듦(3) · 같은 자세에서 얼굴이 어둠에 묻힌 판(2) · 혼자 쓰러진 주민(0)
a, fg = cut(f"{SRC}/164-1.png"); hands = [(600, 1340, 200, 180, 74), (1000, 1470, 190, 190, 78), (960, 1890, 200, 110, 46), (1580, 1750, 170, 170, 40), (500, 1700, 90, 160, 26)]; face = lambda v, e: [(800, 440, 180, 215, -.12, v, -.45, e, [(850, 545, 85, 60)])]
o, r = tone(a, fg, dict(low=(900, 1900), cloth=.95, blood=[(680, 430, 1080, 800)], faces=face(122, [(716, 425, 52), (853, 372, 52)]), hands=hands)); save("bite-3", o, fg, r, 200)
o, r = tone(a, fg, dict(low=(900, 1900), cloth=.8, faces=face(9, []), hands=[(hx, hy, p, q, v * .55) for hx, hy, p, q, v in hands])); save("bite-2", o, fg, r, 200)
y, x = np.mgrid[:2048, :2048]; top = np.interp(x[0], [0, 330, 480, 760, 1100, 1500, 1750, 2047], [1500, 1470, 1400, 1330, 1340, 1370, 1420, 1500]); low = fg & (y > top) & ~((x > 1395) & (x < 1700) & (y > 1690)); low[:, :][nd.binary_opening(low, iterations=8) == 0] = False
o, r = tone(a, low, dict(low=(1300, 1900), cloth=.7, faces=[], hands=[(960, 1890, 200, 110, 34)])); hz = np.maximum.reduce([ell(x, y, 600, 1330, 200, 190), ell(x, y, 1010, 1440, 200, 210), ell(x, y, 1500, 1500, 170, 260)]); o = o * (1 - hz[..., None]) + np.array([13, 12.5, 11.5]) * hz[..., None]
z = np.zeros((2048, 2048), bool); z[low] = True; dbg = save("bite-0", o, z, r, 60)
# 떼(js/horde.js): 166 유리에 매달린 사람 · 167 함께 달려오는 셋. 맨 뒤 남자는 어둠 속에만 둠
a, fg = cut(f"{SRC}/166-2.png", (0, 0, 1010, 2048)); fg[2030:] = False
o, r = tone(a, fg, dict(low=(1100, 2000), cloth=.85, blood=[(320, 590, 520, 860)], faces=[(365, 480, 138, 195, -.15, 122, -.45, [(268, 505, 40), (398, 480, 42)], [(380, 625, 75, 45)])], hands=[(680, 230, 170, 190, 92), (190, 1070, 130, 130, 62)])); dbg += save("z-glass", o, fg, r, 240, dbg=[])
def one(name, box, c, flip=None):
    K = 1.4; a, fg = cut(f"{SRC}/167-2.png", box, K); m = lambda v: tuple(q * K for q in v)
    c = dict(c, low=m(c["low"]), blood=[tuple(int(q * K) for q in b) for b in c["blood"]], hands=[m(h[:4]) + h[4:] for h in c["hands"]], faces=[m(f[:4]) + f[4:7] + ([m(e) for e in f[7]], [m(e) for e in f[8]]) for f in c["faces"]])
    o, r = tone(a, fg, c); return save(name, o, fg, r, 320, flip, [])
dbg += one("z-girl", (0, 0, 910, 1530), dict(low=(700, 1450), cloth=.95, blood=[(395, 285, 480, 380)], faces=[(398, 245, 76, 104, -.3, 124, -.4, [(348, 264, 19), (434, 226, 19)], [(430, 318, 34, 30)])], hands=[(110, 780, 85, 95, 74), (836, 655, 60, 80, 58)]), "z-girl-b")
dbg += one("z-check", (930, 0, 1815, 1530), dict(low=(750, 1450), cloth=.95, blood=[(380, 325, 490, 405)], faces=[(430, 270, 90, 118, 0., 112, .45, [(388, 262, 18), (474, 262, 18)], [(428, 356, 44, 28)])], hands=[(130, 630, 105, 95, 74), (826, 630, 65, 85, 50)]), "z-check-b")
dbg += one("z-old", (1845, 0, 2720, 1530), dict(low=(700, 1400), cloth=.75, blood=[(400, 250, 480, 320)], faces=[(445, 200, 80, 110, 0., 80, .5, [(411, 174, 18), (487, 170, 18)], [(441, 266, 34, 26)])], hands=[(100, 410, 100, 90, 50), (780, 700, 70, 90, 40)]))
if len(sys.argv) > 3:
    s = Image.new("RGB", (sum(i.width for i in dbg) + 20, 660), (40, 42, 40)); X = 0
    for i in dbg: s.paste(i, (X, 640 - i.height), i); X += i.width
    s.save(sys.argv[3])
