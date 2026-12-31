"""벽 · 난간에서 튀어나오는 사람(js/burst.js) 그림 굽기: python3 scripts/elevator/burst.py 285-3.png assets/elevator/img/who/burst-wall.webp
초록(벽 · 난간 자리)과 자홍(배경)만 빼고 1/4 로 줄인다. 자르거나 비틀지 않으므로 그림의 자리(0~1)가 코드의 자리와 같다."""
import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
al = ~(((g > r * 1.25 + 12) & (g > b * 1.25 + 12)) | ((r > g * 1.45 + 14) & (b > g * 1.45 + 14)))
h, w = al.shape; n = w // 512; c = (a * al[..., None]).reshape(h // n, n, w // n, n, 3).mean((1, 3)); m = al.reshape(h // n, n, w // n, n).mean((1, 3))
o = np.dstack([c / np.maximum(m, .01)[..., None], (m >= .5) * 255.]); o[m < .5] = 0
y, x = np.where(m >= .5); print("자리", [round(float(v), 3) for v in (x.min() / m.shape[1], y.min() / m.shape[0], x.max() / m.shape[1], y.max() / m.shape[0])])
Image.fromarray(o.clip(0, 255).astype("uint8"), "RGBA").save(sys.argv[2], lossless=True)
