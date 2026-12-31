"""심야 승강기 — 좀비 몰래 주민 구하기 그림(460~466) → img/who/sn-*.webp (기획팀 7)
새 그림체로 어둡게 그려진 것이라 오려 내기 · 크기 맞추기만 함(characters/그림체_붙임글.md). python3 sneak.py 그림폴더 결과폴더. 없는 그림은 건너뜀"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]
def cut(n, gain=1.):
    a = np.asarray(Image.open(f"{src}/{n}.png").convert("RGB")).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fg = np.minimum(r, b) - g < 70; fg = nd.binary_opening(fg, iterations=2); lab, k = nd.label(fg); s = nd.sum(fg, lab, range(1, k + 1)); fg = np.isin(lab, 1 + np.where(s > 900)[0]); fg = nd.binary_erosion(fg, iterations=3)
    i = nd.distance_transform_edt(~fg, return_distances=False, return_indices=True); c = a[i[0], i[1]]; m = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]; c[m > 14] = c[m > 14].mean(-1, keepdims=True) * .6          # 남은 자홍빛
    return np.dstack([c * gain, fg * 255.])
def box(p): ys, xs = np.where(p[..., 3] > 0); return ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
def save(p, q, h, name, flip=False):
    p = p[q[0]:q[1], q[2]:q[3]]; w = round(p.shape[1] * h / p.shape[0]); A = p[..., 3:] / 255
    f = lambda v: np.asarray(Image.fromarray(v.astype(np.float32)).resize((w, h), Image.BOX)); al = f(A[..., 0]); rgb = np.dstack([f(p[..., i] * A[..., 0]) / np.maximum(al, .02) for i in range(3)])
    im = Image.fromarray(np.dstack([rgb, np.where(al > .5, 255, 0)]).clip(0, 255).round().astype(np.uint8), "RGBA"); (im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im).save(f"{out}/{name}.webp", quality=90); print(name, w, h, round(w / h, 3), "높이 비율", round((q[1] - q[0]) / 2496, 3))
have = lambda n: os.path.exists(f"{src}/{n}.png")
G = {k: cut(n) for k, n in (("sn-eat", "460-1"), ("sn-look", "461-1"), ("sn-left", sys.argv[3] if len(sys.argv) > 3 else "465-1")) if have(n)}
b = [box(p) for p in G.values()]; q = (min(v[0] for v in b), max(v[1] for v in b), min(v[2] for v in b), max(v[3] for v in b))          # 같은 네모로 잘라 고개만 움직이게
for k, p in G.items(): save(p, q, 520, k)
for k, n, fl in (("sn-peek", "462-1", 0), ("sn-peek-l", "462-1", 1), ("sn-step", "463-2", 0), ("sn-step2", "463-2", 1), ("sn-stop", "464-1", 0), ("sn-bit", "466-1", 0)):
    # 주민은 뛰어서 타는 그림(jogger)과 밝기를 맞춤
    if have(n): p = cut(n, .78 if k != "sn-bit" else 1.); save(p, box(p), 640, k, fl)
