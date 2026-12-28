# 주사위 합 숫자 그림(캡컷, 4칸 x 3줄에 1~9 · 0): 자홍 바탕을 지우고 높이 · 밑선을 맞춰 0~9 순서로 5x2 한 장에 구움
#   python scripts/marble/digitart.py <원본.png>  →  assets/marble/effects/digits.webp (칸 220x320, css/fx.css 의 .dg 와 같은 크기)
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H, W = a.shape[:2]; a[:int(H * .075), :int(W * .085)] = a[10, -10]  # 만든 곳 표시 자리는 바탕색
bg = np.median(a[4:40, -60:].reshape(-1, 3), 0); mag = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; al = np.clip(1 - (mag - 20) / 190, 0, 1)
solid = nd.binary_erosion(al > .97, iterations=2); near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True); rgb = np.where(solid[..., None], a, a[near[0], near[1]])
lum = rgb.mean(2, keepdims=True); gold = np.clip((lum - 70) / 90, 0, 1); rgb = rgb * (1 - gold) + np.clip((rgb - lum) * 1.35 + lum * 1.16 + 6, 0, 255) * gold  # 금빛 면만 더 밝고 진하게 — 휴대폰에서 갈색으로 보이지 않게
rgba = np.dstack([rgb, al * 255]).round().astype('uint8'); lab, n = nd.label(al > .4); big = [i + 1 for i, s in enumerate(nd.sum(al > .4, lab, range(1, n + 1))) if s > 4000]; assert len(big) == 10, len(big)
at = {}
for i in big: y, x = nd.center_of_mass(lab == i); at[int(y * 3 / H) * 4 + int(x * 4 / W)] = i
CW, CH = 220, 320; out = Image.new('RGBA', (CW * 5, CH * 2)); grow = {i: nd.binary_dilation(lab == i, iterations=5) for i in big}
for c, i in at.items():
    d = (c + 1) % 10; p = rgba.copy(); p[..., 3] = np.where(grow[i], p[..., 3], 0); ys, xs = np.nonzero(p[..., 3] > 40); q = Image.fromarray(p[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA'); z = (CH - 8) / q.height; q = q.resize((min(CW - 4, round(q.width * z)), CH - 8), Image.LANCZOS); out.alpha_composite(q, (d % 5 * CW + (CW - q.width) // 2, d // 5 * CH + 4)); print(d, q.size)
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects/digits.webp'); out.save(f, quality=90, method=6); print(out.size, os.path.getsize(f))
