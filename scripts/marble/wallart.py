# 특별한 칸 뒤에 서는 낮은 벽의 그림(핫플레이스 · 올림픽): 사용자가 만든 그림들을 한 판에 앉힘
#   python scripts/marble/wallart.py <원본 폴더>  →  assets/marble/board/wall-hot.webp · wall-oly.webp
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/marble/'); O = sys.argv[1]; W, H, F = 640, 268, 16


def panel(name, bg, art, size, at, frame):
    im = bg.crop((0, int(bg.height * .3), bg.width, int(bg.height * .3 + bg.width * H / W))).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)).convert('RGBA'); a = art.copy(); a.thumbnail(size, Image.LANCZOS)
    for cx in at:  # 가운데는 건물에 가리므로 양쪽에 하나씩
        x, y = cx - a.width // 2, H // 2 - a.height // 2; glow = Image.new('RGBA', (W, H)); glow.paste((6, 14, 40, 235), (x, y), a); im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(7))); im.alpha_composite(a, (x, y))
    d = ImageDraw.Draw(im)
    for k in range(F): c = [int(p + (q - p) * abs(k / (F - 1) * 2 - .7) / 1.3) for p, q in zip(*frame)]; d.rectangle((k, k, W - 1 - k, H - 1 - k), outline=tuple(c) + (255,))
    m = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(m).rounded_rectangle((0, 0, W * 2 - 1, H * 2 + 60), 50, fill=255); im.putalpha(m.resize((W, H), Image.LANCZOS)); im.save(R + f'board/wall-{name}.webp', quality=88, method=6); print(name, os.path.getsize(R + f'board/wall-{name}.webp'))


def tint(im, a, b, k):  # 밝기에 맞춰 두 색 사이로 물들임
    f = np.asarray(im.convert('RGB')).astype(float); l = (f.max(2) / 255)[..., None]; t = np.array(a) * (1 - l) + np.array(b) * l; return Image.fromarray(np.clip(f * (1 - k) + t * k, 0, 255).astype('uint8'))


oly = Image.open(R + 'board/stage-oly.webp').convert('RGB').crop((860, 0, 1300, 440)); hot = Image.open(R + 'board/stage-hot.webp').convert('RGB').crop((760, 0, 1500, 740))
src = Image.open(O + '/olympic-arch-v1.png').convert('RGB').resize((1280, 1280)); f = np.asarray(src).astype(float)
al = np.clip((1 - np.clip((np.minimum(f[..., 0], f[..., 2]) - f[..., 1]) / 255, 0, 1) - .2) / .6, 0, 1); f[..., 0] = np.where(al < .98, np.minimum(f[..., 0], f[..., 1] * 1.5), f[..., 0]); f[..., 2] = np.where(al < .98, np.minimum(f[..., 2], f[..., 1]), f[..., 2])
wreath = Image.fromarray(np.dstack([f, al * 255]).astype('uint8'), 'RGBA').crop((730, 95, 1190, 595))
panel('oly', tint(oly, (20, 74, 190), (170, 220, 255), .8), wreath, (230, 220), (145, 495), ((120, 84, 24), (255, 226, 140)))
panel('hot', tint(hot, (214, 60, 10), (255, 214, 90), .85), Image.open(R + 'effects/hot-emblem.webp').convert('RGBA'), (230, 220), (145, 495), ((120, 84, 24), (255, 226, 140)))
