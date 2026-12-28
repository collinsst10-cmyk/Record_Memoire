# 도시 · 관광지 미니어처 네 개를 한 장에 뽑은 그림(캡컷, 파란 바탕 2x2) → 투명 배경 · 받침 크기와 자리를 맞춘 640 WebP
#   python scripts/marble/miniart.py <원본.png> berlin athens sydney vienna   (왼쪽 위 · 오른쪽 위 · 왼쪽 아래 · 오른쪽 아래, 빼려면 -)
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble'); BASE, CX, CY = 448, 320, 440  # 받침 너비, 받침 가운데 — 모든 미니어처가 같음(scene.js PLOT)
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = a.shape[:2]; a[:int(H * .075), :int(W * .085)] = a[10, -10]
blue = a[..., 2] - a[..., :2].max(2); al = np.clip(1 - (blue - 95) / 110, 0, 1); solid = nd.binary_erosion(al > .98, iterations=2)
near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True); rgb = np.where(solid[..., None], a, a[near[0], near[1]]); edge = nd.binary_dilation(al < .5, iterations=5); over = np.maximum(0, rgb[..., 2] - rgb[..., :2].max(2) * 1.08); rgb[..., 2] -= np.where(edge, over, 0)  # 가장자리에 비친 파란 기만 덜어 냄(바다 · 강은 그대로)
rgba = np.dstack([rgb, al * 255]).round().astype('uint8')
for n, name in enumerate(sys.argv[2:6]):
    if name == '-': continue
    r, k = divmod(n, 2); p = rgba[r * H // 2:(r + 1) * H // 2, k * W // 2:(k + 1) * W // 2].copy(); lab, m = nd.label(p[..., 3] > 60); s = np.bincount(lab.ravel()); s[0] = 0; keep = nd.binary_dilation(lab == s.argmax(), iterations=2); p[..., 3] = np.where(keep, p[..., 3], 0); f = p[..., 3] > 128
    # 받침: 아래에서 재야 옆으로 나온 건물에 속지 않음. 앞 꼭짓점 = 가장 아래, 너비 = 아래쪽 절반에서 가장 넓은 줄
    ys = np.nonzero(f.sum(1) > 6)[0]; bot = ys.max(); xs = np.nonzero(f.sum(0) > 6)[0]; L, R = xs.min(), xs.max(); w = R - L; z = BASE / w; cy = bot - w * .2962; q = Image.fromarray(p, 'RGBA'); q = q.convert('RGBa').resize((round(q.width * z), round(q.height * z)), Image.LANCZOS).convert('RGBA'); o = Image.new('RGBA', (640, 640)); o.paste(q, (round(CX - (L + R) / 2 * z), round(CY - cy * z)))
    path = next(f'{OUT}/{d}/{name}/mini.webp' for d in ('cities', 'attractions') if os.path.exists(f'{OUT}/{d}/{name}/mini.webp')); o.save(path, 'WEBP', quality=90, method=6); print(name, 'w', w, 'box', o.getbbox(), os.path.getsize(path) // 1024, 'KB')
