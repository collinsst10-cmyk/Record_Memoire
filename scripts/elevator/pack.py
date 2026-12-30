"""심야 승강기 — 구운 EXR 을 게임 그림으로(bpy 가 든 파이썬으로 실행)
  python scripts/elevator/pack.py <EXR 폴더>      복도는 제곱근(stage.js 가 제곱해서 더함), 엘리베이터는 sRGB"""
import os, sys
import numpy as np, bpy
from PIL import Image
src = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "elevator", "img"); os.makedirs(f"{OUT}/hall", exist_ok=True)
def exr(p):
    im = bpy.data.images.load(os.path.abspath(p)); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1]
rng = np.random.default_rng(1)
def img(x): return Image.fromarray((np.clip(x, 0, 1) * 255 + rng.random(x.shape)).clip(0, 255).astype(np.uint8))     # 어두운 곳 띠가 안 보이게 흩뿌림
for k in ("hall", "ruin"):
    for i in range(6):
        if os.path.exists(f"{src}/{k}{i}.exr"): img(np.sqrt(np.clip(exr(f"{src}/{k}{i}.exr")[..., :3], 0, 1))).save(f"{OUT}/hall/{k}{i}.webp", quality=80, method=6)
srgb = lambda x: np.clip(x, 0, 1) ** (1 / 2.2)
if os.path.exists(f"{src}/doors.exr"):
    img(srgb(exr(f"{src}/doors.exr")[..., :3])).save(f"{OUT}/door.webp", quality=82, method=6)
if os.path.exists(f"{src}/cab.exr"):
    c = exr(f"{src}/cab.exr"); a = c[..., 3:]; rgb = srgb(c[..., :3] / np.maximum(a, 1e-3)); h, w = a.shape[:2]
    from scipy import ndimage                                        # 문턱 앞 겹친 면이 검게 나온 틈을 옆 색으로 메움
    zz = 2.85 - np.arange(h)[:, None] / h * 3.6; hole = (rgb.max(-1) < .06) & (a[..., 0] > .5) & (zz < .02) & (zz > -.2); hole = ndimage.binary_dilation(hole, iterations=3)
    iy, ix = ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True); rgb = rgb[iy, ix]
    full = img(np.concatenate([rgb, a], -1)); s = w / 5.4
    full.crop((round((2.7 - 1.05) * s), 0, round((2.7 + 1.05) * s), h)).save(f"{OUT}/cab-mid.webp", quality=82, method=6)
    full.resize((1800, round(h * 1800 / w)), Image.LANCZOS).save(f"{OUT}/cab.webp", quality=80, method=6)
for r, _, fs in os.walk(OUT):
    if "who" not in r and "face" not in r: print(r[len(OUT):], {f: os.path.getsize(f"{r}/{f}") // 1024 for f in fs})
