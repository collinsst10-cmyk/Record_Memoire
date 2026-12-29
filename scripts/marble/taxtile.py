"""국세청 칸의 % 를 찬스 물음표와 같은 금빛 ₩ 로(사용자 2026-12-29 「왜 퍼센트야」) → board/tile-tax.webp        python3 scripts/marble/taxtile.py   (tileset.py 로 새로 구웠을 때만 이어서 한 번)"""
import cv2, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
P = Path(__file__).resolve().parents[2] / "assets/marble/board/tile-tax.webp"; S, W, H = 4, 372, 732; CX, CY = 186, 258
im = Image.open(P).convert("RGBA"); al = im.getchannel("A"); a = np.asarray(im.convert("RGB")).astype(np.float32)
t, b = a[70:96].mean(0), a[430:470].mean(0)                                          # 표시가 있던 자리를 위아래 바닥색으로 이어 지움
t, b = [cv2.GaussianBlur(v[None], (0, 0), 6)[0] for v in (t, b)]
u = np.clip((np.arange(H) - 83) / (450 - 83), 0, 1)[:, None, None]; g = t * (1 - u) + b * u; m = np.zeros((H, W), np.float32); m[104:416, 30:342] = 1; m = cv2.GaussianBlur(m, (0, 0), 7)[..., None]; a = a * (1 - m) + (g + np.random.default_rng(1).normal(0, 1.2, (H, W, 1))) * m
q = Image.new("L", (W * S, H * S)); d = ImageDraw.Draw(q); f = lambda x, y: ((CX + x) * S, (CY + y) * S)
def bar(p0, p1, w): (x0, y0), (x1, y1) = p0, p1; d.polygon([f(x0 - w, y0), f(x0 + w, y0), f(x1 + w, y1), f(x1 - w, y1)], fill=255)
for p0, p1 in (((-112, -134), (-60, 134)), ((0, -134), (-60, 134)), ((0, -134), (60, 134)), ((112, -134), (60, 134))): bar(p0, p1, 19)
for y in (-46, 10): d.rounded_rectangle([*f(-146, y - 11), *f(146, y + 11)], 5 * S, fill=255)
M = cv2.GaussianBlur((np.asarray(q) > 0).astype(np.float32), (0, 0), 2.2 * S); M = (M > .5).astype(np.uint8); D = cv2.distanceTransform(M, cv2.DIST_L2, 5) / S
yy = (np.arange(H * S) / S - (CY - 122))[:, None] / 268; xx = np.arange(W * S)[None] / S / W; k = np.clip(yy * .75 + xx * .25, 0, 1)[..., None]
gold = np.array([250, 219, 118], np.float32) * (1 - k) + np.array([212, 157, 58], np.float32) * k; z = cv2.GaussianBlur(np.clip(D, 0, 5), (0, 0), .8 * S); gx, gy = np.gradient(z, axis=1) * S, np.gradient(z, axis=0) * S; lit = np.clip(gx * .55 + gy * .8, -1, 1)[..., None]
c = gold * (1 + lit * .3); groove = np.exp(-((D - 6.2) / .9) ** 2)[..., None]; c = c * (1 - groove * .42); hi = np.exp(-((D - 7.9) / .8) ** 2)[..., None]; c = c + (255 - c) * hi * .4 * (1 - k)
sm = lambda v: cv2.resize(v.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA); A = sm(M.astype(np.float32))[..., None]; c = np.dstack([sm(np.clip(c[..., i], 0, 255) * M) for i in range(3)]) / np.maximum(A, 1e-3)
sh = cv2.GaussianBlur(np.roll(A[..., 0], (6, 3), (0, 1)), (0, 0), 4)[..., None] * .55; a = a * (1 - sh) + np.array([12, 24, 44]) * sh; a = a * (1 - A) + c * A
o = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); o.putalpha(al); o.save(P, quality=92, method=6)
