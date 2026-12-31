"""벽 · 난간에서 튀어나오는 사람(js/burst.js · js/hang.js) 그림 굽기
python3 scripts/elevator/burst.py 285-3.png assets/elevator/img/who/burst-wall.webp        장면 속 모습(286-2 는 burst-wall-b, 287-2 는 burst-rail)
python3 scripts/elevator/burst.py near 286-2.png 287-2.png assets/elevator/img/hang/burst.webp   못 닫았을 때 석 장씩(문 앞 · 코앞 · 얼굴)
초록(벽 · 난간 자리)과 자홍(배경), 왼쪽 위 작은 글자만 빼고 1/4 로 줄인다. 자르거나 비틀지 않으므로 그림의 자리(0~1)가 코드의 자리와 같다."""
import sys
import numpy as np
from PIL import Image
def key(path):
    a = np.asarray(Image.open(path).convert("RGB")).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = ~(((g > r * 1.25 + 12) & (g > b * 1.25 + 12)) | ((r > g * 1.45 + 14) & (b > g * 1.45 + 14))); h, w = al.shape; al[:int(h * .09), :int(w * .1)] = False
    return a, al
def small(a, al, n):
    h, w = al.shape; c = (a * al[..., None]).reshape(h // n, n, w // n, n, 3).mean((1, 3)); m = al.reshape(h // n, n, w // n, n).mean((1, 3))
    o = np.dstack([c / np.maximum(m, .01)[..., None], (m >= .5) * 255.]); o[m < .5] = 0; return o, m
W, H = 268, 583
# 얼굴 가운데(그림의 0~1) · 칸마다 (배율, 얼굴이 놓일 자리 x y, 어두워지기 시작하는 y · 다 어두운 y)
NEAR = [((.51, .26), [(.3, 103, 190, 250, 420), (.6, 134, 235, 390, 580), (1.12, 134, 270, 640, 900)]), ((.497, .245), [(.3, 103, 190, 250, 390), (.6, 134, 235, 390, 580), (1.12, 134, 280, 640, 900)])]
def near(paths, out):
    S = Image.new("RGB", (W * 6, H), (4, 5, 5))
    for j, p in enumerate(paths):
        a, al = key(p); g = a.mean(2, keepdims=True); a = (g + (a - g) * .45) * .88; e = al.copy(); e[2:-2, 2:-2] &= al[4:, 2:-2] & al[:-4, 2:-2] & al[2:-2, 4:] & al[2:-2, :-4]; al = e; im = Image.fromarray(np.dstack([a * al[..., None], al * 255.]).astype("uint8"), "RGBA"); (cx, cy), L = NEAR[j]
        for i, (s, x, y, d0, d1) in enumerate(L):
            n = round(im.width * s); q = im.convert("RGBa").resize((n, n), Image.LANCZOS).convert("RGBA"); c = Image.new("RGBA", (W, H), (4, 5, 5, 255)); t = Image.new("RGBA", (W, H)); t.paste(q, (round(x - cx * n), round(y - cy * n))); c.alpha_composite(t)
            v = np.asarray(c.convert("RGB")).astype(float); k = 1 - np.clip((np.arange(H) - d0) / (d1 - d0), 0, 1); v = 4 + (v - 4) * k[:, None, None]; S.paste(Image.fromarray(v.clip(0, 255).astype("uint8")), ((j * 3 + i) * W, 0))
    S.save(out, quality=90, method=6)
if sys.argv[1] == "near": near(sys.argv[2:4], sys.argv[4])
else:
    a, al = key(sys.argv[1]); o, m = small(a, al, al.shape[1] // 512); y, x = np.where(m >= .5)
    print("자리", [round(float(v), 3) for v in (x.min() / 512, y.min() / 512, x.max() / 512, y.max() / 512)]); Image.fromarray(o.clip(0, 255).astype("uint8"), "RGBA").save(sys.argv[2], lossless=True)
