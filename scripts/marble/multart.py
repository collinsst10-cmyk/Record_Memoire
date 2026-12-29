# 통행료를 낼 때 크게 뜨는 배수 글자(사용자 제작 그림, 초록 배경 3x3: 줄 = 핫플레이스 · 올림픽 · 그 밖, 칸 = 2 · 3 · 4배)
#   python scripts/marble/multart.py <mult-letters-v1.png>  →  assets/marble/effects/mult.webp (칸 264x200)
import os, sys
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/effects/mult.webp'); W, H = 264, 200
f = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((1280, 1280))).astype(float); m = np.maximum(f[..., 0], f[..., 2]); a = 1 - np.clip((f[..., 1] - m) / 235, 0, 1)
a = np.where(a < .12, 0, np.where(a > .9, 1, a)); s = np.maximum(a, .01)[..., None]; c = np.clip((f - np.array([0, 255, 0]) * (1 - s)) / s, 0, 255); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2])); im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA')
o = Image.new('RGBA', (W * 3, H * 3))
for y in range(3):
    for x in range(3):
        k = im.crop((x * 427, y * 427, x * 427 + 426, y * 427 + 426)); b = np.asarray(k)[..., 3] > 200; ys = np.where(b.sum(1) > 60)[0]; xs = np.where(b.sum(0) > 8)[0]  # 불꽃 끝은 빼고 글자 몸통으로 크기를 맞춤
        x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]; r = min((W - 8) / (x1 - x0), (H - 24) / (y1 - y0)); p = (x0 - (W / r - (x1 - x0)) / 2, y1 - (H - 4) / r); o.paste(k.transform((W, H), Image.AFFINE, (1 / r, 0, p[0], 0, 1 / r, p[1]), Image.BICUBIC), (x * W, y * H))
o.save(R, quality=84, method=6); print(os.path.getsize(R))
