"""찬스카드 더미 그림(힉스필드 원본 2048) → 카드 묶음 stack.webp + 빈 받침 tray.webp. python deckart.py <chance-deck-v1.png> <나올 폴더>
게임은 묶음을 남은 장수만큼 아래로 내리고 받침에 닿는 선(BASE) 아래를 잘라, 한 장씩 낮아지게 그린다(scene.js 의 drawDeck).
받침 가운데는 카드에 가려져 원본에 없으므로, 뒤쪽 금테는 보이는 금테의 단면을 이어 그리고 바닥은 둘레 색을 부드럽게 번지게 채운다."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1:3]
OUT = 768
BASE = [(265, 1295), (272, 1312), (290, 1330), (490, 1456), (800, 1652), (840, 1673), (890, 1685), (950, 1673), (1010, 1636), (1240, 1474), (1600, 1219), (1760, 1115), (1780, 1098), (1787, 1080)]
im = Image.open(src).convert('RGBA'); a = np.asarray(im).astype(np.float32)
poly = [(0, 0), (0, 1128), (258, 1128), (260, 1141)] + BASE + [(1792, 1000), (1795, 915), (2048, 905), (2048, 0)]
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(poly, fill=255); m = np.asarray(m.filter(ImageFilter.GaussianBlur(.8))).astype(np.float32) / 255
stack = a.copy(); stack[..., 3] *= m
# 빈 받침: 뒤쪽 테두리 길
L, R, SL, SR = (240, 1153.6), (1812, 934), -.632, .597
X = (R[1] - SR * R[0] - L[1] + SL * L[0]) / (SL - SR); xs = np.arange(2048); y = np.maximum(L[1] + SL * (xs - L[0]), R[1] + SR * (xs - R[0]))
W = 95; near = np.abs(xs - X) < W; t = (xs - (X - W)) / (2 * W); y0, y1 = L[1] + SL * (X - W - L[0]), R[1] + SR * (X + W - R[0])
yc = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * (L[1] + SL * (X - L[0])) + t ** 2 * y1; y = np.where(near, yc, y)
D = 74
def prof(x0, x1, base, sl): # 보이는 테두리의 세로 단면 평균
    p = []
    for x in range(x0, x1): yy = base[1] + sl * (x - base[0]) - 6 + np.arange(D); i = np.floor(yy).astype(int); f = (yy - i)[:, None]; p.append(a[i, x] * (1 - f) + a[i + 1, x] * f)
    return np.mean(p, 0)
pl, pr = prof(226, 250, L, SL), prof(1802, 1826, R, SR)
tray = a.copy(); hole = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(17))) > 8
tray[hole] = 0; x0, x1 = 244, 1806; know = ~hole; know[:, :x0] = know[:, x1:] = True
Y = np.arange(2048)[:, None]; k = np.clip((xs - X) / 260 + .5, 0, 1)
for x in range(x0, x1):
    p = pl * (1 - k[x]) + pr * k[x]; dy = Y[:, 0] - (y[x] - 6); s = (dy >= 0) & (dy < D - 1); i = dy[s].astype(int); f = (dy[s] - i)[:, None]; col = p[i] * (1 - f) + p[i + 1] * f; w = hole[s, x]; idx = np.where(s)[0][w]; tray[idx, x] = col[w]; know[idx, x] = True; up = (dy < 0) & hole[:, x]; know[up, x] = True
# 바닥: 둘레 색을 번지게(1/8 크기에서 라플라스)
S = 8; g = lambda z: z.reshape(256, S, 256, S, -1).mean((1, 3)); solid = know & (tray[..., 3] > 250); w = g(solid.astype(np.float32)); c = g(tray[..., :3] * solid[..., None]) / np.maximum(w, 1e-3); fix = w[..., 0] > .5
need = g((~know).astype(np.float32))[..., 0] > 0; v = np.where(fix[..., None], c, c[fix & np.roll(need, 3, 0)].mean(0) if (fix & np.roll(need, 3, 0)).any() else 200.); free = need & ~fix
for _ in range(6000): n = (np.roll(v, 1, 0) + np.roll(v, -1, 0) + np.roll(v, 1, 1) + np.roll(v, -1, 1)) / 4; v[free] = n[free]
big = np.stack([np.asarray(Image.fromarray(v[..., j]).resize((2048, 2048), Image.BICUBIC)) for j in range(3)], -1); u = ~know; tray[u, :3] = big[u]; tray[u, 3] = 255
soft = Image.fromarray(tray.clip(0, 255).astype('uint8')); bl = np.asarray(soft.filter(ImageFilter.GaussianBlur(5))); e = np.asarray(Image.fromarray((u * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)[..., None] / 255; tr = np.asarray(soft).astype(np.float32); tr = tr * (1 - e) + bl * e
for n, z in (('stack', stack), ('tray', tr)): z[z[..., 3] < 10] = 0; Image.fromarray(z.clip(0, 255).astype('uint8')).resize((OUT, OUT), Image.LANCZOS).save(f'{out}/chance-{n}.webp', quality=90, method=6)
