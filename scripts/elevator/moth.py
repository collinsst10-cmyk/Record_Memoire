"""낯 나방 그림(470 · 471 · 472) → assets/elevator/img/moth. 자홍 배경을 빼고 몸통이 한가운데 오게 네모로 자름.
python3 scripts/elevator/moth.py a 470-1.png 471-1.png · fold 472-1.png
눈 뜬 그림(두 번째)은 눈 감은 그림과 같은 자리로 자름"""
import sys, numpy as np
from PIL import Image
OUT, N = "assets/elevator/img/moth/", 192
def key(p):
    a = np.asarray(Image.open(p).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g; al = np.clip(1 - (m - 40) / 90, 0, 1); k = np.clip(m, 0, None) * (al < 1)
    a = np.stack([r - k, g, b - k], -1).clip(0, 255); return np.dstack([a, al * 255])
def frame(a):
    ys, xs = np.where(a[..., 3] > 128); y0, y1 = ys.min(), ys.max(); al = a[..., 3] > 128
    c = min(range(a.shape[1] // 2 - 120, a.shape[1] // 2 + 121, 2), key=lambda c: -sum((al[:, c - d] & al[:, c + d]).sum() for d in range(4, min(c, a.shape[1] - c) - 1, 16)))
    h = max(c - xs.min(), xs.max() - c, (y1 - y0) / 2) + 4; return c, (y0 + y1) / 2, h
def cut(a, f, name):
    c, m, h = f; im = Image.fromarray(a.astype("uint8"), "RGBA"); p = np.asarray(im).astype(float); p[..., :3] *= p[..., 3:] / 255
    im = Image.fromarray(p.astype("uint8"), "RGBA").crop([round(v) for v in (c - h, m - h, c + h, m + h)]).resize((N, N), Image.LANCZOS)
    p = np.asarray(im).astype(float); p[..., :3] = (p[..., :3] / np.maximum(p[..., 3:] / 255, .02)).clip(0, 255); Image.fromarray(p.astype("uint8"), "RGBA").save(OUT + name + ".webp", quality=92, exact=True)
if __name__ == "__main__":
    k, *P = sys.argv[1:]; a = key(P[0]); f = frame(a)
    if k == "fold": cut(a, f, "fold")
    else: cut(a, f, k + "0"); cut(key(P[1]), f, k + "1")
