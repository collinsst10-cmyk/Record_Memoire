"""심야 승강기 — 「뜻밖의 장소」 그림(9:16 사진풍)을 복도 그림 여섯 장으로. hall.py 와 다른 점: 그곳의 색 빛 하나를 먼 끝 그림(5)에 담아, 복도가 어두워져도 그 빛은 남음
  python3 scripts/elevator/odd.py <그림.png> <이름>   값은 아래 P 한 줄씩"""
import sys, os
import numpy as np
import cv2
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "img", "hall")
# tone 왼쪽 색 빛을 이 색으로 물들임(등이 다 꺼졌을 때 둘레가 희게 남지 않게) · base 색이 없는 곳에 남길 빛
# vp 소실점 · wall 벽선(stage.js HALLS 와 같게) · gain 등 밝기 · hue 색 빛(r g b 가중) · at 색 빛 [x, y, 가로, 세로] 퍼짐(자른 그림 비율) · glow 그 세기 · shade 그늘에 묻을 곳 [x, y, 가로, 세로, 남길 밝기]
P = {
    "h31t-": dict(vp=.463, wall=1.6, gain=.72, hue=(-.5, 1, -.5), at=[(.40, .43, .20, .15)], glow=1.5, shade=[(.23, .52, .10, .15, .22), (.755, .50, .11, .17, .25), (.61, .46, .05, .08, .6)]),
    "h32t-": dict(vp=.42, wall=1.72, gain=2.0, hue=(1, 0, -1), at=[(.5, .30, .17, .09), (.5, .515, .13, .05)], glow=3, shade=[(.5, .0, .5, .08, .5)]),
    "h33t-": dict(vp=.42, wall=1.72, gain=.62, hue=(1, 0, -1), at=[(.24, .44, .13, .12), (.40, .55, .13, .08)], glow=1.4, shade=[(.5, 1, .55, .22, .36), (.5, .74, .32, .2, .5), (.9, .56, .14, .3, .4)]),
    "h34t-": dict(vp=.42, wall=1.9, gain=.95, hue=(.5, .5, -1), at=[(.70, .44, .06, .10), (.70, .56, .08, .10)], glow=.55, shade=[(.62, .50, .14, .1, .6), (.5, 1, .5, .2, .5)]),
    "h35t-": dict(vp=.42, wall=1.9, gain=.8, hue=(1, -.6, -.4), at=[(.295, .51, .05, .03), (.32, .57, .10, .05), (.533, .426, .02, .015)], glow=2.4, tone=(1, .2, .15), base=.16, shade=[(.5, 1, .6, .25, .4), (.25, .54, .03, .03, .35)]),
    "h36t-": dict(vp=.42, wall=1.78, gain=.52, hue=(-1, 0, 1), at=[(.21, .39, .08, .17), (.79, .39, .08, .17), (.42, .56, .07, .06)], glow=1.7, shade=[(.5, 1, .6, .25, .4), (.35, .72, .25, .14, .55)]),
}
src, name = sys.argv[1], sys.argv[2]; o = P[name]; im = Image.open(src).convert("RGB"); t = max(0, (o["vp"] - .42) / .58); im = im.crop((0, round(t * im.height), im.width, im.height)); H = 1080; im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
if o["vp"] == .42 and im.height == H: a0 = np.asarray(im).copy(); q = np.zeros(a0.shape[:2], np.uint8); q[:round(.05 * H), :round(.09 * im.width)] = 255 if name > "h33" else 0; im = Image.fromarray(cv2.inpaint(a0, q, 5, cv2.INPAINT_TELEA)) if q.any() else im      # 왼쪽 위 「Ai」 표시 지움
def paint(v):
    """사진을 지금 복도와 같은 손그림으로(콜린스 「너무 사실적인건 싫어」 「배경은 지금 좋아」): 잔결을 붓 면으로 뭉치고, 밝기를 몇 단계로 나누고, 물건 가장자리에 어두운 선"""
    v = v.astype(np.float32) / 255; R = 2; n = R + 1; best = None                                  # 쿠와하라: 네 귀퉁이 가운데 가장 고른 쪽의 평균
    mean = cv2.blur(v, (n, n), borderType=cv2.BORDER_REFLECT); L = v @ np.float32([.3, .59, .11]); var = cv2.blur(L * L, (n, n), borderType=cv2.BORDER_REFLECT) - cv2.blur(L, (n, n), borderType=cv2.BORDER_REFLECT) ** 2
    sh = lambda q, i, j: np.roll(np.roll(q, i, 0), j, 1); C = [(sh(var, i, j), sh(mean, i, j)) for i in (-1, 1) for j in (-1, 1)]; k = np.argmin(np.stack([c[0] for c in C]), 0); q = np.take_along_axis(np.stack([c[1] for c in C]), k[None, ..., None], 0)[0]
    q = cv2.bilateralFilter(q.astype(np.float32), 5, .06, 3); l = q @ np.float32([.3, .59, .11]); N = 20; u = np.sqrt(l) * N; f = u - np.floor(u); step = ((np.floor(u) + np.clip((f - .5) * 3 + .5, 0, 1)) / N) ** 2; q = q * (step / (l + 1e-4))[..., None]
    g = cv2.GaussianBlur(np.sqrt(L), (0, 0), 1.3) - cv2.GaussianBlur(np.sqrt(L), (0, 0), 3.2); line = np.clip((-g - .008) / .035, 0, 1) * np.clip(np.sqrt(L) * 5, 0, 1); q = q * (1 - .62 * line)[..., None]
    return np.clip(q, 0, 1)
a = paint(np.asarray(im)) ** 2.2; h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; x, y = (X + .5) / w, (Y + .5) / h
B = lambda cx, cy, sx, sy: np.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) ** 1.5)
c = a * o["gain"]
for cx, cy, sx, sy, k in o["shade"]: c = c * (1 - (1 - k) * B(cx, cy, sx, sy))[..., None]
sat = np.clip((a * np.array(o["hue"])).sum(-1) / (a.max(-1) + .004) * 2.2, 0, 1); m = np.clip(sum(B(*q) for q in o["at"]), 0, 1) * (o.get("base", .25) + (1 - o.get("base", .25)) * sat); m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))) / 255.
glow = a * m[..., None] * o["glow"]; glow = np.where((x < .45)[..., None], glow.max(-1, keepdims=True) * np.array(o["tone"]) * .5 + glow * .5 * np.array([1, .5, .45]), glow) if "tone" in o else glow; c = c * (1 - m * .85)[..., None]
dx = np.abs(x - .5) * 2 / o["wall"]; dy = y - .42; s = 1.57 / .58; k = np.clip(np.maximum.reduce([dx, dy * s / 1.5, -dy * s / 1.58]), .02, 1.6); depth = 1.9 / k - 1.9
LY, BASE = [1.9, 5.1, 8.3, 11.5, 14.7], [.62, .95, .8, .9, .7]; g = np.stack([1 / (1 + ((depth - v) / 1.9) ** 2) for v in LY]); g /= g.sum(0)
save = lambda v, i: Image.fromarray((np.sqrt(np.clip(v, 0, 1)) * 255).round().astype(np.uint8)).save(f"{OUT}/{name}{i}.webp", quality=90, method=6)
for i in range(5): save(c * (g[i] / BASE[i] / .92)[..., None], i)
far = np.clip((depth - 4) / 8, 0, 1)[..., None]; save(glow + a * .22 * far, 5); print(name, im.size, round(w / h, 4))
# 객석: 가로 통로보다 앞에 있는 의자들을 따로 오려, 통로를 지나가는 윤곽을 가림(stage.js 의 box · front). 밝기는 첫 판 9층의 등에 맞춰 구움
if name == "h32t-":
    from PIL import ImageDraw
    K = 4; M = Image.new("L", (w * K, h * K)); d = ImageDraw.Draw(M); S = lambda p: (p[0] / 1125 * w * K, p[1] / 2000 * h * K)
    L = [(0, 1030), (390, 1030), (397, 1070), (397, 1192), (368, 1262), (326, 1355), (266, 1490), (178, 1700), (0, 1800)]; R = [(1125, 1030), (738, 1030), (732, 1070), (732, 1192), (762, 1262), (800, 1355), (862, 1490), (955, 1700), (1125, 1800)]
    for q in (L, R): d.polygon([S(p) for p in q], fill=255)
    for u, v in ((-60, 32), (40, 147), (158, 271), (280, 390), (738, 849), (858, 968), (978, 1087), (1098, 1200)): d.rounded_rectangle([S((u, 1009)), S((v, 1090))], radius=26 / 2000 * h * K, fill=255)
    M = M.resize((w, h), Image.LANCZOS)
    LT = [.306, .163, .064, .072, .056, 1.1]; ly = [np.asarray(Image.open(f"{OUT}/{name}{i}.webp")).astype(float) / 255 for i in range(6)]
    gr = .3; v = sum(ly[i] ** 2 * LT[i] for i in range(5)) + ly[5] ** 2 * LT[5] * (1 - .5 * gr); v = v * .92; v = v / (1 + v * .3); v = v ** .4545; l = (v * [.3, .59, .11]).sum(-1, keepdims=True); q = np.clip((l - .3) / .42, 0, 1); q = q * q * (3 - 2 * q)
    v = (v + (l * [1.02, 1, .95] - v) * .62 * gr) * (1 + ((.6 + .52 * q) - 1) * gr); v = v / (1.2 * (LT[1] / .95) ** .45)
    out = np.dstack([np.clip(v, 0, 1) * 255, np.asarray(M)]).round().astype(np.uint8); y0, y1 = round(.5 * h), round(.91 * h); Image.fromarray(out[y0:y1], "RGBA").save(f"{OUT}/{name}box.webp", quality=90, method=6); print("box", y0 / h, y1 / h)
