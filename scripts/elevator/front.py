# 첫 화면 두 가지(js/front.js)의 그림을 구움. 원본은 공유 폴더의 콜린스 그림: 104 복도 · 63 승강기 문 · 253 들여다보는 사람.
# 쓰는 법: python3 scripts/elevator/front.py [공유 폴더]  → assets/elevator/img/screen/fr-*.webp
# 문은 벌린 만큼 두 짝을 옆으로 옮기기만 함(늘이지 않음). 자리를 바꾸면 front.js 의 HALL · GAP 도 같이 바꿀 것
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files"
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/elevator/img/")
H = 1266
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .5
A = lambda im: np.asarray(im).astype(float)
grid = lambda w, h: np.mgrid[0:h, 0:w].astype(float)
def dots(a, x0=0, y0=0):
    yy, xx = np.mgrid[y0:y0 + a.shape[0], x0:x0 + a.shape[1]]
    return np.clip(np.round((a + BAY[yy % 4, xx % 4][..., None] * 7) / 7) * 7, 0, 255).astype("uint8")
def cool(a, s): g = a.mean(2, keepdims=True); return (g + (a - g) * s) * np.array([.93, 1, 1])
def save(a, name): p = R + "screen/fr-%s.webp" % name; Image.fromarray(a).save(p, quality=90, method=6, alpha_quality=100); print(name, a.shape[1], a.shape[0], os.path.getsize(p) // 1024, "KB")

# 1. 복도 끝에 선 사람 (585 x 1266, 바탕 하나 + 사람이 선 조각 셋)
W = 585; yy, xx = grid(W, H); s = Image.open(SRC + "/elevator/gen/104-3.png").convert("RGB").resize((W, int(2720 * W / 1530)), 1); top = H - s.height
o = Image.new("RGB", (W, H)); o.paste(s, (0, top)); b = A(o); b[:top] = b[top:top + 30].mean((0, 1)); b[:top + 120, :130] = (12, 12, 11)
b = np.maximum(cool(b, .8) - 9, 0) * (.12 + .95 * np.clip(1 - ((xx - W / 2) / 330) ** 2 - ((yy - top - 520) / 520) ** 2, 0, 1) ** .8)[..., None]
b *= np.clip(np.minimum(xx, W - 1 - xx) / 46, 0, 1)[..., None]
save(dots(b), "hall")
def stand(who, h, foot, br, name, head=0, low=.3):
    f = Image.open(R + "who/%s.webp" % who).convert("RGBA"); f = f.resize((int(f.width * h / f.height), h), 1); a = A(f); x = W // 2 - f.width // 2; y = foot - h
    t = np.where(np.arange(h) < h * head, 2.3, np.linspace(1, low, h))[:, None, None]; al = a[..., 3:] / 255; c = b[y:foot, x:x + f.width] * (1 - al) + cool(a[..., :3], .25) * br * t * al
    save(dots(c, x, y), name); print("  자리", x, y)
stand("walker-b", 128, top + 590, .26, "back"); stand("walker", 150, top + 602, .25, "turned", .13); stand("walker", 330, top + 742, .17, "near", .13, .12)

# 2. 문틈으로 보는 얼굴 (1000 x 1266, 가운데가 문틈. 바탕 + 틈 안의 사람 + 문을 쥔 손가락)
W = 1000; OP = 184; X0, X1 = W // 2 - OP // 2, W // 2 + OP // 2; yy, xx = grid(W, H); s = Image.open(SRC + "/elevator/gen/63-4.png").convert("RGB"); k = H / 1530; s = s.resize((int(2720 * k), H), 1); a0, a1 = int(1310 * k), int(1412 * k)
o = Image.new("RGB", (W, H)); o.paste(s.crop((0, 0, a0, H)), (X0 - a0, 0)); o.paste(s.crop((a1, 0, s.width, H)), (X1, 0)); d = np.where(xx < X0, X0 - xx, np.where(xx > X1, xx - X1, 0))
fall = (np.clip((H - 60 - yy) / 420, 0, 1) * np.clip((yy + 120) / 330, 0, 1))[..., None]
b = cool(A(o), .55) * ((.10 + 1.15 * np.exp(-d / 70)) * (.25 + .75 * np.clip(1 - ((xx - W / 2) / 900) ** 2 - ((yy - 560) / 700) ** 2, 0, 1)))[..., None]
b[:, X0:X1] = (4, 7, 7); b *= (np.clip(np.minimum(xx, W - 1 - xx) / 60, 0, 1))[..., None]; save(dots(b * fall), "gap")
SC, FY = .245, 440; f = Image.open(SRC + "/253-2.png").convert("RGB"); f = f.resize((int(f.width * SC), int(f.height * SC)), 1); a = A(f); r, g, u = a[..., 0], a[..., 1], a[..., 2]
key = ((r - g > 70) & (u - g > 70) & (r > 120)) | ((g - r > 70) & (g - u > 70)); m = A(Image.fromarray((~key * 255).astype("uint8")).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.6))) / 255
E = int(452 * SC); a = np.minimum(a, a[..., 1:2] + 14); h, w = m.shape; yy = np.arange(h)[:, None]; lit = .05 + .8 * np.clip(1 - (yy - 200) / 330, 0, 1); a = cool(a, .35) * lit[..., None] * fall[FY:FY + h, :1]
rgba = lambda c, al, x, y: np.dstack([dots(c, x, y), (np.clip(al, 0, 1) * 255).astype("uint8")])
save(rgba(a[:, E:], m[:, E:], X0, FY), "face"); print("  자리", X0, FY)
hm = m[:, :E].copy(); pad = 24; big = np.zeros((h + pad, E + pad)); big[pad // 2:pad // 2 + h, pad:] = hm; sh = A(Image.fromarray((big * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(8))) / 255; sh = np.roll(sh, (8, -5), (0, 1)) * .75
al = big + sh * (1 - big); c = np.zeros((*big.shape, 3)); c[pad // 2:pad // 2 + h, pad:] = a[:, :E]; c = c * (big / np.maximum(al, .001))[..., None]
ys = np.where(big.max(1) > .1)[0]; t0, t1 = max(0, ys[0] - 24), min(len(big), ys[-1] + 30); xs = np.where(big.max(0) > .1)[0][0] - 24; xs = max(0, xs)
save(rgba(c[t0:t1, xs:], al[t0:t1, xs:], 0, 0), "hand"); print("  자리", X0 - E - pad + xs, FY - pad // 2 + t0)
