"""찬스 한 벌을 같은 재질로 구움: 짙은 남색 에나멜 + 금빛 방사선 + 두께 있는 금 물음표      python3 scripts/marble/chanceset.py   (pip install opencv-python-headless pillow numpy)
   칸 board/plain-chance.webp · 카드 뒷면 chance/back-normal · back-gold · 날아가는 카드 board/chance-card.webp · 더미 board/chance-deck.webp(맨 위 카드만 새 그림으로, 살짝 비껴 놓음)
   사용자 2026-12-28 「찬스카드 부분은 왜이렇게 밋밋해졌냐」 — 단색 바닥에 물음표만 남기지 말 것. 물음표 모양은 사용자가 만든 찬스 그림(chance-tile.webp)에서"""
import cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2] / "assets/marble"
S = 2
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
lerp = lambda a, b, t: a * (1 - t) + b * t
src = cv2.imread(str(R / "board/chance-tile.webp"))[150:470, 58:264].astype(np.float32); g = np.clip((src[..., 2] - src[..., 0] + 70 - 90) * 5, 0, 255)  # 물음표(상아 + 금테)
g = cv2.GaussianBlur(cv2.resize(g, None, fx=8, fy=8, interpolation=cv2.INTER_CUBIC), (0, 0), 9); GL = (g > 127).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(GL)
for i in range(1, n):
    if st[i, 4] < 20000: GL[lab == i] = 0
ys, xs = np.where(GL); GL = GL[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def fill(m):                                             # 속이 빈 테만 잡혔으면 메움
    c, h = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); o = np.zeros_like(m); cv2.drawContours(o, c, -1, 1, -1); return o
GL = np.pad(fill(GL), 60); GL = (cv2.GaussianBlur(GL.astype(np.float32), (0, 0), 16) > .5).astype(np.uint8); ys, xs = np.where(GL); GL = GL[ys.min():ys.max() + 1, xs.min():xs.max() + 1]  # 획의 가장자리를 매끈하게
def glyph(w, h, cx, cy, size):                           # size = 물음표 키
    k = size / GL.shape[0]; m = np.float32([[k, 0, cx - GL.shape[1] * k / 2], [0, k, cy - size / 2]]); return cv2.warpAffine(GL * 255, m, (w, h), flags=cv2.INTER_AREA).astype(np.float32) / 255
def ground(w, h, c0, c1, cy):                            # 가운데가 환하고 가장자리가 짙은 에나멜
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot((x - w / 2) / w, (y - cy) / h * 1.0) * 1.7; return lerp(hexc(c0), hexc(c1), np.clip(d, 0, 1)[..., None])
def rays(im, cx, cy, n, r0, r1, col, a, turn=0.):        # 끝으로 갈수록 스미는 가는 금빛 쐐기
    h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); t = (np.arctan2(y - cy, x - cx) / (2 * np.pi) * n + turn) % 1; r = np.hypot(x - cx, y - cy); e = r * 2 * np.pi / n  # 한 쐐기의 너비(px)
    body = np.clip(.5 - (np.abs(t - .5) - .15) * e / S, 0, 1); f = np.clip((r - r0) / (r0 * .25), 0, 1) * np.clip(1 - (r - r0) / (r1 - r0), 0, 1) ** 1.15
    lit = np.clip(.5 - np.abs((t - .35) * e) / (S * 1.6), 0, 1) * .5; al = (body * f * a)[..., None]; im = im * (1 - al) + col * al; hi = (lit * f * a * 1.6)[..., None]; return im * (1 - hi) + hexc("#fff0c0") * hi
def gold(im, m, depth, rim):                             # 옆면(두께) → 그림자 → 둥근 면 + 윤. 빛은 왼쪽 위
    a = cv2.GaussianBlur(m, (0, 0), S * .5); sh = cv2.GaussianBlur(np.roll(a, (int(depth * 1.9), int(depth * .5)), (0, 1)), (0, 0), depth * .8)[..., None] * .62; im = im * (1 - sh) + hexc("#040d22") * sh
    ln = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(depth * .42) | 1,) * 2))
    for k in range(int(depth), -1, -1):
        b = np.roll(ln if k == int(depth) else a, k, 0)[..., None]; im = im * (1 - b) + (hexc("#3a2006") if k == int(depth) else lerp(hexc("#b87818"), hexc("#6b3f08"), k / depth)) * b
    b = np.clip(a, 0, 1); d = cv2.distanceTransform((b > .5).astype(np.uint8), cv2.DIST_L2, 5); z = np.where(d < rim, np.sin(np.clip(d / rim, 0, 1) * np.pi / 2) * rim * .95, rim * .95); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), rim * .2)
    gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3) / 8; q = np.sqrt(gx ** 2 + gy ** 2 + 1); l = np.clip((gx * .5 + gy * .62 + .6) / q, 0, 1.2)
    h, w = m.shape; yy = np.linspace(0, 1, h)[:, None]; ys = np.where(m.max(1) > .5)[0]; v = np.clip((np.arange(h)[:, None] - ys.min()) / max(1, ys.max() - ys.min()), 0, 1)[..., None]
    base = np.where(v < .5, lerp(hexc("#fff1b4"), hexc("#ffcf4d"), v * 2), lerp(hexc("#ffcf4d"), hexc("#e59a1c"), v * 2 - 1)); t = l[..., None]
    col = np.where(t < .6, lerp(hexc("#8a5208"), base, np.clip(t / .6, 0, 1)), lerp(base, hexc("#fffbe6"), np.clip((t - .6) / .35, 0, 1))); al = b[..., None]; return im * (1 - al) + col * al
def frame(im, pad, wd, r, col="#e9c06a"):                # 카드 둘레의 금줄
    h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); qx, qy = np.abs(x - w / 2) - (w / 2 - pad - r), np.abs(y - h / 2) - (h / 2 - pad - r); d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    a = np.clip(wd / 2 - np.abs(d) + .5, 0, 1)[..., None]; return im * (1 - a) + lerp(hexc("#fff0bd"), hexc(col), np.clip((x + y) / (w + h), 0, 1)[..., None]) * a
def out(im, name, w, h, q=90): cv2.imwrite(str(R / name), cv2.resize(np.clip(im, 0, 255), (w, h), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(name)

# 칸: 이름 띠가 없는 칸이라 물음표를 크게
W, H = 372, 732; w, h = W * S, H * S; cy = h * .5
im = ground(w, h, "#1f56a8", "#0c2456", cy); im = rays(im, w / 2, cy, 18, w * .2, w * 1.0, hexc("#f0b234"), .8, .25); im = gold(im, glyph(w, h, w / 2, cy - 8 * S, h * .6), 15 * S, 13 * S); out(im, "board/plain-chance.webp", W, H)
# 카드 뒷면(2:3)
def card(c0, c1, ray, a, W=800, H=1200):
    w, h = W * S, H * S; cy = h * .5; im = ground(w, h, c0, c1, cy); im = rays(im, w / 2, cy, 24, w * .17, w * .8, hexc(ray), a, .25); im = frame(im, 44 * S, 9 * S, 46 * S); im = frame(im, 62 * S, 2.6 * S, 32 * S); return gold(im, glyph(w, h, w / 2, cy - 10 * S, h * .5), 26 * S, 26 * S)
nv = card("#2460b8", "#0b2050", "#f0b234", .95); out(nv, "chance/back-normal/art.webp", 800, 1200, 86); out(nv, "board/chance-card.webp", 400, 600)
gd = card("#ffe08a", "#c8811a", "#fff6d2", .9); out(gd, "chance/back-gold/art.webp", 800, 1200, 86)
# 더미: 원래 더미 위에 새 카드 한 장을 비껴 얹음. 네 점 = 맨 위 카드의 왼쪽 위 · 오른쪽 위 · 오른쪽 아래 · 왼쪽 아래
st = cv2.imread(str(R / "board/chance-stack.webp"), cv2.IMREAD_UNCHANGED).astype(np.float32); K = 3; O = 768 * K
Q = np.float32([(427.5, 107.5), (691, 261.5), (345, 516.5), (79, 361.5)]); C = Q.mean(0); U0, V0 = (Q[1] - Q[0]), (Q[3] - Q[0])
def lay(turn, lift, k):                                  # 카드 평면에서 turn 도 돌리고 lift 만큼 듦
    t = np.deg2rad(turn); L = []
    for a, b in ((-.5, -.75), (.5, -.75), (.5, .75), (-.5, .75)): x, y = a * np.cos(t) - b * np.sin(t), a * np.sin(t) + b * np.cos(t); L.append(C + (U0 * x + V0 * y / 1.5) * k - (0, lift))
    return np.float32(L) * K
c = cv2.resize(np.clip(nv, 0, 255), (800, 1200), interpolation=cv2.INTER_AREA)[..., ::-1]; m = np.zeros((1200, 800), np.uint8); r = 60
cv2.rectangle(m, (r, 0), (799 - r, 1199), 255, -1); cv2.rectangle(m, (0, r), (799, 1199 - r), 255, -1); [cv2.circle(m, p, r, 255, -1) for p in ((r, r), (799 - r, r), (r, 1199 - r), (799 - r, 1199 - r))]
P0 = np.float32([(0, 0), (800, 0), (800, 1200), (0, 1200)]); big = cv2.resize(st, (O, O), interpolation=cv2.INTER_CUBIC); rgb, al = big[..., :3], np.clip(big[..., 3:] / 255, 0, 1)
rgb = np.clip((rgb - 128) * 1.08 + 134, 0, 255)          # 옆면을 조금 환하고 또렷하게
def put(rgb, al, quad, img, a):
    M = cv2.getPerspectiveTransform(P0, quad); i = cv2.warpPerspective(img, M, (O, O), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE); b = cv2.warpPerspective(m, M, (O, O), flags=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255 * a; n = b + al * (1 - b); return np.where(n > 0, (i * b + rgb * al * (1 - b)) / np.maximum(n, 1e-4), 0), n
flat = np.full((1200, 800, 3), 0, np.float32)
def shade(rgb, al, quad, blur, a): M = cv2.getPerspectiveTransform(P0, quad); b = cv2.GaussianBlur(cv2.warpPerspective(m, M, (O, O)).astype(np.float32) / 255, (0, 0), blur)[..., None] * a * al; return rgb * (1 - b) + hexc("#06122e")[::-1] * b, al
rgb, al = put(rgb, al, lay(0, 0, .985), cv2.resize(cv2.GaussianBlur(ground(100, 150, "#1d529f", "#0f2f68", 75), (0, 0), 2), (800, 1200))[..., ::-1], 1)  # 아래 카드는 민무늬
rgb, al = shade(rgb, al, lay(-9, -6, 1.0), 9 * K, .75); T = 7
for z in range(T, -1, -1): rgb, al = put(rgb, al, lay(-9, 16 - z, 1.0), c if z == 0 else flat + (np.array([222, 240, 250]) if z % 3 else np.array([168, 196, 214])), 1)
o = np.dstack([rgb, al * 255]); al4 = o[..., 3:] / 255; p = cv2.resize(np.dstack([o[..., :3] * al4, o[..., 3:]]), (768, 768), interpolation=cv2.INTER_AREA); p[..., :3] = np.where(p[..., 3:] > 0, p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0)
cv2.imwrite(str(R / "board/chance-deck.webp"), np.clip(p, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 92]); print("deck")
